import { useEffect, useState } from 'react';
import { testConnection } from './components/FirebaseConfig';
import { WelcomePage } from './components/WelcomePage';
import { LabDashboard } from './components/LabDashboard';
import { UserProfile } from './components/UserProfile';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  clearSession,
  createEmptyLabState,
  loadLabState,
  loadSession,
  saveLabState,
  saveSession,
} from './services/SessionManager';
import type { LabUser, LabUserState } from './types/lab';

export default function App() {
  const [user, setUser] = useState<LabUser | null>(() => loadSession());
  const [labState, setLabState] = useState<LabUserState>(() => {
    const existing = loadSession();
    return existing ? loadLabState(existing.userId) : createEmptyLabState();
  });
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    void testConnection();
  }, []);

  const handleEnterLab = (nextUser: LabUser) => {
    saveSession(nextUser);
    setUser(nextUser);
    setLabState(loadLabState(nextUser.userId));
    setProfileOpen(false);
  };

  const handleUpdateLabState = (
    updater: (prev: LabUserState) => LabUserState
  ) => {
    setLabState((prev) => {
      const next = updater(prev);
      if (user) {
        saveLabState(user.userId, next);
      }
      return next;
    });
  };

  const handleLogout = () => {
    clearSession();
    setProfileOpen(false);
    setUser(null);
    setLabState(createEmptyLabState());
  };

  return (
    <ErrorBoundary>
      {user ? (
        <>
          <LabDashboard
            user={user}
            labState={labState}
            onUpdateLabState={handleUpdateLabState}
            onOpenProfile={() => setProfileOpen(true)}
          />
          <UserProfile
            user={user}
            isOpen={profileOpen}
            onClose={() => setProfileOpen(false)}
            onLogout={handleLogout}
          />
        </>
      ) : (
        <WelcomePage onEnterLab={handleEnterLab} />
      )}
    </ErrorBoundary>
  );
}
