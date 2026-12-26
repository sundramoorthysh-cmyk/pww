import { useState } from 'react';
import {
  X,
  User,
  Mail,
  Briefcase,
  Calendar,
  LogOut,
  Settings,
} from 'lucide-react';
import type { LabUser } from '../types/lab';
import { FirebaseConfigGuide } from './FirebaseConfig';

interface UserProfileProps {
  user: LabUser;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export function UserProfile({
  user,
  isOpen,
  onClose,
  onLogout,
}: UserProfileProps) {
  const [showConfig, setShowConfig] = useState(false);

  if (!isOpen) return null;

  const formattedDate = (() => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(user.createdAt));
    } catch {
      return 'Registered';
    }
  })();

  const initials = user.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1F33]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="User profile"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-[#0F2942]">
              User Profile
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile panel"
              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0F2942]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Identity summary */}
          <div className="px-6 py-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0F2942] text-sm font-semibold text-white">
                {initials || 'VL'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold text-[#0F2942]">
                  {user.fullName}
                </p>
                <p className="text-sm text-[#0D9488]">{user.occupation}</p>
              </div>
            </div>

            <dl className="mt-6 divide-y divide-slate-100 border-y border-slate-200">
              <div className="flex items-center gap-3 py-3.5">
                <User className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">Full Name</dt>
                  <dd className="truncate text-sm font-medium text-[#0F2942]">
                    {user.fullName}
                  </dd>
                </div>
              </div>
              <div className="flex items-center gap-3 py-3.5">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">Email ID</dt>
                  <dd className="truncate text-sm font-medium text-[#0F2942]">
                    {user.email}
                  </dd>
                </div>
              </div>
              <div className="flex items-center gap-3 py-3.5">
                <Briefcase className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">Occupation</dt>
                  <dd className="truncate text-sm font-medium text-[#0F2942]">
                    {user.occupation}
                  </dd>
                </div>
              </div>
              <div className="flex items-center gap-3 py-3.5">
                <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">Registered On</dt>
                  <dd className="text-sm font-medium text-[#0F2942]">
                    {formattedDate}
                  </dd>
                </div>
              </div>
            </dl>

            {/* Config & Security toggle */}
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setShowConfig((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 text-left text-sm font-medium text-[#0F2942] transition-colors hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Settings className="h-4 w-4 text-slate-500" />
                  Firebase Setup &amp; Security Notes
                </span>
                <span className="text-xs text-[#0D9488]">
                  {showConfig ? 'Hide' : 'View'}
                </span>
              </button>
              {showConfig && (
                <div className="mt-4">
                  <FirebaseConfigGuide />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Logout footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#0F2942] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
          <p className="mt-2 text-center text-xs text-slate-500">
            Logging out clears your browser session only. Your registration
            record remains saved in Firebase.
          </p>
        </div>
      </div>
    </div>
  );
}
