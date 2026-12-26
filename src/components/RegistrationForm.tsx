import React, { useRef, useState } from 'react';
import {
  User,
  Mail,
  Briefcase,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Info,
} from 'lucide-react';
import {
  OCCUPATION_OPTIONS,
  type LabUser,
  type OccupationOption,
  type ValidationErrors,
} from '../types/lab';
import {
  findUserByEmail,
  registerUser,
  validateEmailOnly,
  validateRegistrationInput,
  VALIDATION_RULES,
} from '../services/FirebaseUserService';

interface RegistrationFormProps {
  onSuccess: (user: LabUser, isReturning: boolean) => void;
}

type FormMode = 'register' | 'returning';

export function RegistrationForm({ onSuccess }: RegistrationFormProps) {
  const [mode, setMode] = useState<FormMode>('register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [occupation, setOccupation] = useState<OccupationOption | ''>('');
  const [customOccupation, setCustomOccupation] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [existingUserMatch, setExistingUserMatch] = useState<LabUser | null>(
    null
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const inFlightRef = useRef(false);

  const resetFeedback = () => {
    setServerError(null);
    setExistingUserMatch(null);
    setSuccessMessage(null);
  };

  const switchMode = (nextMode: FormMode) => {
    if (submitting) return;
    setMode(nextMode);
    setErrors({});
    resetFeedback();
  };

  const handleContinueExisting = (user: LabUser) => {
    if (inFlightRef.current) return;
    setSuccessMessage(`Welcome back, ${user.fullName}. Entering the laboratory...`);
    window.setTimeout(() => onSuccess(user, true), 550);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current) return;

    resetFeedback();
    const validationErrors = validateRegistrationInput({
      fullName,
      email,
      occupation,
      customOccupation,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    inFlightRef.current = true;
    setSubmitting(true);

    try {
      const result = await registerUser({
        fullName,
        email,
        occupation,
        customOccupation,
      });

      if (result.status === 'created') {
        setSuccessMessage(
          'Registration saved successfully. Opening the Virtual Laboratory...'
        );
        window.setTimeout(() => {
          onSuccess(result.user, false);
        }, 700);
        return;
      }

      if (result.status === 'exists') {
        setExistingUserMatch(result.user);
        setSubmitting(false);
        inFlightRef.current = false;
        return;
      }

      setServerError(result.message);
      setSubmitting(false);
      inFlightRef.current = false;
    } catch {
      setServerError(
        'An unexpected error occurred while saving your registration. Please try again.'
      );
      setSubmitting(false);
      inFlightRef.current = false;
    }
  };

  const handleReturningSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current) return;

    resetFeedback();
    const emailError = validateEmailOnly(email);
    if (emailError) {
      setErrors({ email: emailError });
      return;
    }

    setErrors({});
    inFlightRef.current = true;
    setSubmitting(true);

    try {
      const result = await findUserByEmail(email);

      if (result.status === 'found') {
        setSuccessMessage(
          `Profile found for ${result.user.fullName}. Entering the laboratory...`
        );
        window.setTimeout(() => {
          onSuccess(result.user, true);
        }, 650);
        return;
      }

      if (result.status === 'not_found') {
        setServerError(
          'No registration was found for this email address. Please register as a new user.'
        );
        setSubmitting(false);
        inFlightRef.current = false;
        return;
      }

      setServerError(result.message);
      setSubmitting(false);
      inFlightRef.current = false;
    } catch {
      setServerError(
        'Unable to look up your profile right now. Please try again.'
      );
      setSubmitting(false);
      inFlightRef.current = false;
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Mode selector */}
      <div
        role="tablist"
        aria-label="Registration mode"
        className="grid grid-cols-2 rounded-lg bg-slate-100 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => switchMode('register')}
          className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
            mode === 'register'
              ? 'bg-white text-[#0F2942] shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          New Registration
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'returning'}
          onClick={() => switchMode('returning')}
          className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
            mode === 'returning'
              ? 'bg-white text-[#0F2942] shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          Returning User
        </button>
      </div>

      {/* Status banners */}
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{serverError}</span>
        </div>
      )}

      {existingUserMatch && (
        <div
          role="status"
          className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-950"
        >
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div className="space-y-1">
              <p className="font-medium">
                This email is already registered as {existingUserMatch.fullName}
              </p>
              <p className="text-xs leading-relaxed text-amber-900">
                To protect existing records, we did not overwrite the stored
                profile ({existingUserMatch.occupation}).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleContinueExisting(existingUserMatch)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2942] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#163A5F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
            >
              <span>Continue as {existingUserMatch.fullName}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setExistingUserMatch(null);
                setEmail('');
              }}
              className="rounded-md border border-amber-300 bg-white px-3 py-2 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100/60"
            >
              Use another email
            </button>
          </div>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-3 text-sm text-teal-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
          <span>{successMessage}</span>
        </div>
      )}

      {mode === 'register' ? (
        <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-full-name"
              className="block text-sm font-medium text-[#0F2942]"
            >
              Full Name
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="reg-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                maxLength={VALIDATION_RULES.fullNameMax}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) {
                    setErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                  if (serverError) setServerError(null);
                }}
                disabled={submitting || Boolean(successMessage)}
                placeholder="e.g., Dr. Ananya Nair"
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? 'full-name-error' : undefined}
                className={`h-11 w-full rounded-lg border bg-white pr-3.5 pl-10 text-sm text-[#0F2942] placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-2 ${
                  errors.fullName
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-300 hover:border-slate-400 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                }`}
              />
            </div>
            {errors.fullName && (
              <p id="full-name-error" className="text-xs font-medium text-red-600">
                {errors.fullName}
              </p>
            )}
          </div>

          {/* Email ID */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-email"
              className="block text-sm font-medium text-[#0F2942]"
            >
              Email ID
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="reg-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={VALIDATION_RULES.emailMax}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                  resetFeedback();
                }}
                disabled={submitting || Boolean(successMessage)}
                placeholder="name@university.edu"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                className={`h-11 w-full rounded-lg border bg-white pr-3.5 pl-10 text-sm text-[#0F2942] placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-2 ${
                  errors.email
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-300 hover:border-slate-400 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                }`}
              />
            </div>
            {errors.email && (
              <p id="email-error" className="text-xs font-medium text-red-600">
                {errors.email}
              </p>
            )}
          </div>

          {/* Occupation Dropdown */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-occupation"
              className="block text-sm font-medium text-[#0F2942]"
            >
              Occupation
            </label>
            <div className="relative">
              <Briefcase
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                id="reg-occupation"
                name="occupation"
                value={occupation}
                onChange={(e) => {
                  const val = e.target.value as OccupationOption | '';
                  setOccupation(val);
                  if (val !== 'Other') setCustomOccupation('');
                  setErrors((prev) => ({
                    ...prev,
                    occupation: undefined,
                    customOccupation: undefined,
                  }));
                  if (serverError) setServerError(null);
                }}
                disabled={submitting || Boolean(successMessage)}
                aria-invalid={Boolean(errors.occupation)}
                aria-describedby={
                  errors.occupation ? 'occupation-error' : undefined
                }
                className={`h-11 w-full appearance-none rounded-lg border bg-white pr-10 pl-10 text-sm transition-colors duration-150 focus:outline-none focus:ring-2 ${
                  occupation ? 'text-[#0F2942]' : 'text-slate-400'
                } ${
                  errors.occupation
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-300 hover:border-slate-400 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                }`}
              >
                <option value="" disabled>
                  Select your occupation
                </option>
                {OCCUPATION_OPTIONS.map((option) => (
                  <option key={option} value={option} className="text-[#0F2942]">
                    {option}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
            {errors.occupation && (
              <p id="occupation-error" className="text-xs font-medium text-red-600">
                {errors.occupation}
              </p>
            )}
          </div>

          {/* Conditional Custom Occupation */}
          {occupation === 'Other' && (
            <div className="animate-fade-slide-up space-y-1.5">
              <label
                htmlFor="reg-custom-occupation"
                className="block text-sm font-medium text-[#0F2942]"
              >
                Specify Occupation
              </label>
              <input
                id="reg-custom-occupation"
                name="customOccupation"
                type="text"
                maxLength={VALIDATION_RULES.occupationMax}
                value={customOccupation}
                onChange={(e) => {
                  setCustomOccupation(e.target.value);
                  if (errors.customOccupation) {
                    setErrors((prev) => ({
                      ...prev,
                      customOccupation: undefined,
                    }));
                  }
                }}
                disabled={submitting || Boolean(successMessage)}
                placeholder="e.g., Instrumentation Engineer"
                aria-invalid={Boolean(errors.customOccupation)}
                aria-describedby={
                  errors.customOccupation ? 'custom-occupation-error' : undefined
                }
                className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-[#0F2942] placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-2 ${
                  errors.customOccupation
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-300 hover:border-slate-400 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                }`}
              />
              {errors.customOccupation && (
                <p
                  id="custom-occupation-error"
                  className="text-xs font-medium text-red-600"
                >
                  {errors.customOccupation}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || Boolean(successMessage)}
            className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#163A5F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Registration...</span>
              </>
            ) : (
              <>
                <span>Enter Laboratory</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleReturningSubmit} noValidate className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-600">
            Enter the email address you previously registered to resume your
            Virtual Laboratory session.
          </p>

          <div className="space-y-1.5">
            <label
              htmlFor="ret-email"
              className="block text-sm font-medium text-[#0F2942]"
            >
              Registered Email ID
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="ret-email"
                name="returningEmail"
                type="email"
                autoComplete="email"
                maxLength={VALIDATION_RULES.emailMax}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                  resetFeedback();
                }}
                disabled={submitting || Boolean(successMessage)}
                placeholder="name@university.edu"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'ret-email-error' : undefined}
                className={`h-11 w-full rounded-lg border bg-white pr-3.5 pl-10 text-sm text-[#0F2942] placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-2 ${
                  errors.email
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-300 hover:border-slate-400 focus:border-[#0D9488] focus:ring-[#0D9488]/20'
                }`}
              />
            </div>
            {errors.email && (
              <p id="ret-email-error" className="text-xs font-medium text-red-600">
                {errors.email}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || Boolean(successMessage)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Looking up Profile...</span>
              </>
            ) : (
              <>
                <span>Continue to Laboratory</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <p className="text-center text-xs text-slate-500">
            First time here?{' '}
            <button
              type="button"
              onClick={() => switchMode('register')}
              className="font-medium text-[#0D9488] underline-offset-2 hover:underline"
            >
              Create a registration
            </button>
          </p>
        </form>
      )}

      {/* Honest security disclosure */}
      <p className="border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
        Your name, email ID, and occupation are stored solely for laboratory
        session access. Because this entry form does not require a password,
        email lookup does not verify inbox ownership; enable Firebase
        Authentication before storing sensitive or graded records.
      </p>
    </div>
  );
}
