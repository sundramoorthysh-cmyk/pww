import type { LabUser, LabUserState } from '../types/lab';

const SESSION_STORAGE_KEY = 'vlab_session_v1';
const LAB_DATA_PREFIX = 'vlab_lab_data_v1_';

export function createEmptyLabState(): LabUserState {
  return {
    observations: {
      'ohms-law': [],
      pendulum: [],
      titration: [],
    },
    reports: [],
    answeredViva: {},
  };
}

export function saveSession(user: LabUser): void {
  try {
    const minimalSession: LabUser = {
      userId: user.userId,
      fullName: user.fullName,
      email: user.email,
      occupation: user.occupation,
      createdAt: user.createdAt,
    };
    window.localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(minimalSession)
    );
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function loadSession(): LabUser | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LabUser>;
    if (
      typeof parsed.userId === 'string' &&
      parsed.userId.length >= 10 &&
      typeof parsed.fullName === 'string' &&
      parsed.fullName.trim().length > 0 &&
      typeof parsed.email === 'string' &&
      parsed.email.includes('@') &&
      typeof parsed.occupation === 'string' &&
      parsed.occupation.trim().length > 0
    ) {
      return {
        userId: parsed.userId,
        fullName: parsed.fullName,
        email: parsed.email,
        occupation: parsed.occupation,
        createdAt:
          typeof parsed.createdAt === 'string'
            ? parsed.createdAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadLabState(userId: string): LabUserState {
  try {
    const raw = window.localStorage.getItem(`${LAB_DATA_PREFIX}${userId}`);
    if (!raw) return createEmptyLabState();
    const parsed = JSON.parse(raw) as Partial<LabUserState>;
    return {
      observations: {
        'ohms-law': Array.isArray(parsed.observations?.['ohms-law'])
          ? parsed.observations['ohms-law']
          : [],
        pendulum: Array.isArray(parsed.observations?.pendulum)
          ? parsed.observations.pendulum
          : [],
        titration: Array.isArray(parsed.observations?.titration)
          ? parsed.observations.titration
          : [],
      },
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      answeredViva:
        parsed.answeredViva && typeof parsed.answeredViva === 'object'
          ? parsed.answeredViva
          : {},
    };
  } catch {
    return createEmptyLabState();
  }
}

export function saveLabState(userId: string, state: LabUserState): void {
  try {
    window.localStorage.setItem(
      `${LAB_DATA_PREFIX}${userId}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage errors gracefully
  }
}
