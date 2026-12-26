import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  db,
  getReadableFirebaseError,
  handleFirestoreError,
  OperationType,
} from '../components/FirebaseConfig';
import {
  OCCUPATION_OPTIONS,
  type LabUser,
  type RegistrationInput,
  type ValidationErrors,
} from '../types/lab';

// Validation constants synchronized verbatim with firebase-blueprint.json and firestore.rules
export const VALIDATION_RULES = {
  fullNameMin: 2,
  fullNameMax: 100,
  emailMin: 5,
  emailMax: 160,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  occupationMin: 2,
  occupationMax: 80,
  idPattern: /^[a-zA-Z0-9_-]{10,128}$/,
} as const;

const USERS_COLLECTION = 'users';
const EMAIL_INDEX_COLLECTION = 'emailIndex';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function hashEmail(email: string): Promise<string> {
  const normalized = normalizeEmail(email);
  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function validateEmailOnly(email: string): string | undefined {
  const trimmed = normalizeEmail(email);
  if (!trimmed) {
    return 'Please enter your email address.';
  }
  if (
    trimmed.length < VALIDATION_RULES.emailMin ||
    trimmed.length > VALIDATION_RULES.emailMax ||
    !VALIDATION_RULES.emailPattern.test(trimmed)
  ) {
    return 'Please enter a valid email address (for example, name@university.edu).';
  }
  return undefined;
}

export function validateRegistrationInput(
  input: RegistrationInput
): ValidationErrors {
  const errors: ValidationErrors = {};
  const trimmedName = input.fullName.trim();

  if (!trimmedName) {
    errors.fullName = 'Please enter your full name.';
  } else if (trimmedName.length < VALIDATION_RULES.fullNameMin) {
    errors.fullName = `Full name must be at least ${VALIDATION_RULES.fullNameMin} characters.`;
  } else if (trimmedName.length > VALIDATION_RULES.fullNameMax) {
    errors.fullName = `Full name must be ${VALIDATION_RULES.fullNameMax} characters or fewer.`;
  }

  const emailError = validateEmailOnly(input.email);
  if (emailError) {
    errors.email = emailError;
  }

  if (
    !input.occupation ||
    !OCCUPATION_OPTIONS.includes(input.occupation)
  ) {
    errors.occupation = 'Please select your occupation.';
  } else if (input.occupation === 'Other') {
    const custom = (input.customOccupation || '').trim();
    if (!custom) {
      errors.customOccupation = 'Please specify your occupation.';
    } else if (custom.length < VALIDATION_RULES.occupationMin) {
      errors.customOccupation = `Occupation must be at least ${VALIDATION_RULES.occupationMin} characters.`;
    } else if (custom.length > VALIDATION_RULES.occupationMax) {
      errors.customOccupation = `Occupation must be ${VALIDATION_RULES.occupationMax} characters or fewer.`;
    }
  }

  return errors;
}

function serializeCreatedAt(raw: unknown): string {
  if (raw && typeof raw === 'object' && 'toDate' in raw) {
    const ts = raw as Timestamp;
    return ts.toDate().toISOString();
  }
  if (typeof raw === 'string') {
    return raw;
  }
  return new Date().toISOString();
}

function mapDocToUser(id: string, data: Record<string, unknown>): LabUser {
  return {
    userId: typeof data.userId === 'string' ? data.userId : id,
    fullName: typeof data.fullName === 'string' ? data.fullName : '',
    email: typeof data.email === 'string' ? data.email : '',
    occupation: typeof data.occupation === 'string' ? data.occupation : '',
    createdAt: serializeCreatedAt(data.createdAt),
  };
}

export type RegisterUserResult =
  | { status: 'created'; user: LabUser }
  | { status: 'exists'; user: LabUser }
  | { status: 'error'; message: string };

export type LookupUserResult =
  | { status: 'found'; user: LabUser }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

export async function findUserByEmail(email: string): Promise<LookupUserResult> {
  const normalized = normalizeEmail(email);
  const emailError = validateEmailOnly(normalized);
  if (emailError) {
    return { status: 'error', message: emailError };
  }

  try {
    const emailHash = await hashEmail(normalized);
    const indexPath = `${EMAIL_INDEX_COLLECTION}/${emailHash}`;
    let indexSnap;
    try {
      indexSnap = await getDoc(doc(db, EMAIL_INDEX_COLLECTION, emailHash));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, indexPath);
    }

    if (!indexSnap.exists()) {
      return { status: 'not_found' };
    }

    const indexData = indexSnap.data();
    const userId = indexData?.userId;
    if (typeof userId !== 'string' || !VALIDATION_RULES.idPattern.test(userId)) {
      return { status: 'not_found' };
    }

    const userPath = `${USERS_COLLECTION}/${userId}`;
    let userSnap;
    try {
      userSnap = await getDoc(doc(db, USERS_COLLECTION, userId));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    if (!userSnap.exists()) {
      return { status: 'not_found' };
    }

    return {
      status: 'found',
      user: mapDocToUser(userSnap.id, userSnap.data()),
    };
  } catch (error) {
    return {
      status: 'error',
      message: getReadableFirebaseError(error),
    };
  }
}

export async function registerUser(
  input: RegistrationInput
): Promise<RegisterUserResult> {
  const errors = validateRegistrationInput(input);
  if (Object.keys(errors).length > 0) {
    const firstMsg = Object.values(errors)[0] || 'Please check your input fields.';
    return { status: 'error', message: firstMsg };
  }

  const normalizedEmail = normalizeEmail(input.email);
  const trimmedName = input.fullName.trim().slice(0, VALIDATION_RULES.fullNameMax);
  const resolvedOccupation = (
    input.occupation === 'Other'
      ? (input.customOccupation || '').trim()
      : input.occupation
  ).slice(0, VALIDATION_RULES.occupationMax);

  // Check if this email is already registered to prevent accidental overwrites
  const existing = await findUserByEmail(normalizedEmail);
  if (existing.status === 'found') {
    return { status: 'exists', user: existing.user };
  }
  if (existing.status === 'error') {
    return { status: 'error', message: existing.message };
  }

  try {
    const emailHash = await hashEmail(normalizedEmail);
    const userRef = doc(collection(db, USERS_COLLECTION));
    const userId = userRef.id;
    const indexRef = doc(db, EMAIL_INDEX_COLLECTION, emailHash);

    const batch = writeBatch(db);
    batch.set(userRef, {
      userId,
      fullName: trimmedName,
      email: normalizedEmail,
      occupation: resolvedOccupation,
      createdAt: serverTimestamp(),
    });
    batch.set(indexRef, {
      userId,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${USERS_COLLECTION}/${userId}`);
    }

    const user: LabUser = {
      userId,
      fullName: trimmedName,
      email: normalizedEmail,
      occupation: resolvedOccupation,
      createdAt: new Date().toISOString(),
    };
    return { status: 'created', user };
  } catch (error) {
    return {
      status: 'error',
      message: getReadableFirebaseError(error),
    };
  }
}
