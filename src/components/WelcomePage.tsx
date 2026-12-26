import { FlaskConical } from 'lucide-react';
import { RegistrationForm } from './RegistrationForm';
import type { LabUser } from '../types/lab';

interface WelcomePageProps {
  onEnterLab: (user: LabUser, isReturning: boolean) => void;
}

const WELCOME_IMAGE = '/src/assets/images/welcome_lab_visual_1798276736916.jpg';

export function WelcomePage({ onEnterLab }: WelcomePageProps) {
  return (
    <div className="grid min-h-screen w-full grid-cols-1 items-stretch bg-white lg:grid-cols-12">
      {/* Left registration column */}
      <main className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-6 lg:px-14 lg:py-10 xl:px-20">
        {/* Brand mark */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F2942] text-white">
            <FlaskConical className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <span className="text-lg font-semibold tracking-tight text-[#0F2942]">
            Virtual Laboratory
          </span>
        </div>

        {/* Centered form container */}
        <div className="animate-fade-slide-up mx-auto my-10 w-full max-w-[440px]">
          <header className="mb-8 space-y-2.5">
            <h1 className="text-[clamp(1.75rem,2.8vw,2.25rem)] font-semibold leading-tight tracking-tight text-[#0F2942]">
              Welcome to the Virtual Laboratory
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Please provide your basic information to access the digital
              laboratory and perform interactive experiments.
            </p>
          </header>

          <RegistrationForm onSuccess={onEnterLab} />
        </div>

        {/* Quiet academic footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Digital Science &amp; Engineering Portal</span>
          <span>Physics · Mechanics · Analytical Chemistry</span>
        </footer>
      </main>

      {/* Right visual column */}
      <aside
        aria-label="Laboratory preview"
        className="relative hidden overflow-hidden bg-[#0F2942] lg:col-span-6 lg:block"
      >
        <img
          src={WELCOME_IMAGE}
          alt="Borosilicate volumetric flask and optical prism on a university research workbench"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F33]/85 via-[#0B1F33]/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-14">
          <p className="max-w-md text-xl font-medium leading-snug text-white">
            Conduct calibrated simulations, log tabular observations, plot
            analytical curves, and export lab reports from one workspace.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-teal-100/90">
            <span>Interactive Apparatus</span>
            <span aria-hidden="true">·</span>
            <span>Real-Time Graphing</span>
            <span aria-hidden="true">·</span>
            <span>CSV &amp; Report Export</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
