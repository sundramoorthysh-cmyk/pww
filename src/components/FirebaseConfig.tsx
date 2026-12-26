import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import { ShieldAlert, Terminal, Lock } from 'lucide-react';
import defaultFirebaseConfig from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

// Supports VITE_FIREBASE_* environment variables with fallback to provisioned config
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || defaultFirebaseConfig.apiKey,
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || defaultFirebaseConfig.authDomain,
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || defaultFirebaseConfig.projectId,
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    defaultFirebaseConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    defaultFirebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || defaultFirebaseConfig.appId,
};

export const firestoreDatabaseId =
  import.meta.env.VITE_FIREBASE_DATABASE_ID ||
  defaultFirebaseConfig.firestoreDatabaseId;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    firestoreDatabaseId
);

const app: FirebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export const db: Firestore = getFirestore(app, firestoreDatabaseId);
export const auth: Auth = getAuth(app);

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getReadableFirebaseError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('the client is offline') || lower.includes('network')) {
    return 'Unable to reach Firebase right now. Please check your internet connection and try again.';
  }
  if (lower.includes('quota exceeded')) {
    return 'The daily Firebase Firestore free-tier quota has been exceeded. It resets at midnight Pacific time.';
  }
  if (
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission-denied')
  ) {
    return 'Registration was rejected by Firestore security rules. Please verify your entries or contact your lab administrator.';
  }
  if (lower.includes('already-exists')) {
    return 'An account with this email address is already registered.';
  }
  return 'Could not save your registration to Firebase. Please retry in a moment.';
}

let connectionTested = false;

export async function testConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // A permission-denied response confirms the server was reached.
    return true;
  }
}

export function FirebaseConfigGuide() {
  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
        <div className="flex items-start gap-3">
          <Terminal className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2942]" />
          <div className="min-w-0 space-y-2">
            <h3 className="text-sm font-semibold text-[#0F2942]">
              Environment Variable Configuration
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              This project connects to the provisioned Firestore database via{' '}
              <span className="font-mono text-xs text-[#0F2942]">
                firebase-applet-config.json
              </span>{' '}
              and also accepts optional{' '}
              <span className="font-mono text-xs text-[#0F2942]">
                VITE_FIREBASE_*
              </span>{' '}
              overrides in your environment file:
            </p>
            <pre className="overflow-x-auto rounded-md border border-slate-200 bg-white p-3 font-mono text-xs leading-relaxed text-slate-700">
{`VITE_FIREBASE_API_KEY="your-web-api-key"
VITE_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project.appspot.com"
VITE_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
VITE_FIREBASE_APP_ID="your-web-app-id"
VITE_FIREBASE_DATABASE_ID="your-firestore-database-id"`}
            </pre>
            <p className="text-xs text-slate-500">
              Never place Firebase Admin SDK credentials or service account private
              keys in frontend code or{' '}
              <span className="font-mono">VITE_</span> variables.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#0F2942]">
              Security Note: Password-Free Entry vs. Production Auth
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              Entering an email address alone registers or locates a profile for
              classroom convenience—it does <strong>not</strong> verify ownership
              of that email inbox.
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
              <li>
                Listing or scraping the <span className="font-mono text-xs">users</span>{' '}
                collection is blocked in Firestore rules.
              </li>
              <li>
                Existing profiles cannot be overwritten or deleted from the browser.
              </li>
              <li>
                Duplicate emails are blocked atomically using a SHA-256{' '}
                <span className="font-mono text-xs">emailIndex</span> claim.
              </li>
              <li>
                All writes enforce strict field allowlists, length limits, email
                format checks, and Firestore server timestamps.
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2942]" />
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#0F2942]">
              Upgrading to Full Production Authentication
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              When grading, personal research records, or strict identity checks
              are required, enable Firebase Authentication (Google Sign-In or
              Email/Password with verification) in the Firebase Console and update{' '}
              <span className="font-mono text-xs text-[#0F2942]">
                firestore.rules
              </span>{' '}
              to require{' '}
              <span className="font-mono text-xs text-[#0F2942]">
                request.auth != null &amp;&amp; request.auth.uid == userId
              </span>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
