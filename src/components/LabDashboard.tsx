import { useState } from 'react';
import {
  FlaskConical,
  ArrowRight,
  User as UserIcon,
  Download,
  Printer,
  CheckCircle2,
  XCircle,
  Menu,
  X,
} from 'lucide-react';
import {
  EXPERIMENTS,
  LEARNING_RESOURCES,
  VIVA_QUESTIONS,
  exportObservationsToCsv,
} from '../data/experiments';
import type {
  AppView,
  ExperimentId,
  LabUser,
  LabUserState,
  ObservationRow,
  SavedReport,
} from '../types/lab';
import { ExperimentWorkspace } from './ExperimentWorkspace';
import { FirebaseConfigGuide } from './FirebaseConfig';

interface LabDashboardProps {
  user: LabUser;
  labState: LabUserState;
  onUpdateLabState: (updater: (prev: LabUserState) => LabUserState) => void;
  onOpenProfile: () => void;
}

const BANNER_IMAGE = '/src/assets/images/lab_banner_optics_1798276741605.jpg';

export function LabDashboard({
  user,
  labState,
  onUpdateLabState,
  onOpenProfile,
}: LabDashboardProps) {
  const [view, setView] = useState<AppView>('dashboard');
  const [activeExperiment, setActiveExperiment] =
    useState<ExperimentId>('ohms-law');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<SavedReport | null>(null);

  const totalObservations =
    labState.observations['ohms-law'].length +
    labState.observations.pendulum.length +
    labState.observations.titration.length;

  const answeredCount = Object.keys(labState.answeredViva).length;

  const openExperiment = (id: ExperimentId) => {
    setActiveExperiment(id);
    setView('experiment');
    setMobileMenuOpen(false);
  };

  const navigateTo = (nextView: AppView) => {
    setView(nextView);
    setMobileMenuOpen(false);
  };

  const handleAddObservation = (row: ObservationRow) => {
    onUpdateLabState((prev) => ({
      ...prev,
      observations: {
        ...prev.observations,
        [row.experimentId]: [...prev.observations[row.experimentId], row],
      },
    }));
  };

  const handleDeleteObservation = (experimentId: ExperimentId, rowId: string) => {
    onUpdateLabState((prev) => ({
      ...prev,
      observations: {
        ...prev.observations,
        [experimentId]: prev.observations[experimentId].filter(
          (r) => r.id !== rowId
        ),
      },
    }));
  };

  const handleClearObservations = (experimentId: ExperimentId) => {
    onUpdateLabState((prev) => ({
      ...prev,
      observations: {
        ...prev.observations,
        [experimentId]: [],
      },
    }));
  };

  const handleSaveReport = (report: SavedReport) => {
    onUpdateLabState((prev) => ({
      ...prev,
      reports: [report, ...prev.reports],
    }));
  };

  const handleAnswerViva = (questionId: string, optionIndex: number) => {
    onUpdateLabState((prev) => ({
      ...prev,
      answeredViva: {
        ...prev.answeredViva,
        [questionId]: optionIndex,
      },
    }));
  };

  const handleExportReportCsv = (report: SavedReport) => {
    const keys = Object.keys(report.observations[0]?.values ?? {});
    exportObservationsToCsv(
      report.experimentTitle,
      ['Time', ...keys],
      report.observations.map((r) => [
        r.timestamp,
        ...keys.map((k) => r.values[k] ?? ''),
      ])
    );
  };

  const navItems: { label: string; view: AppView }[] = [
    { label: 'Dashboard', view: 'dashboard' },
    { label: 'Experiments', view: 'experiment' },
    { label: 'History', view: 'history' },
    { label: 'Resources', view: 'resources' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      {/* 3-zone top bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-semibold tracking-tight text-[#0F2942]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#0F2942] text-white">
              <FlaskConical className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <span>Virtual Laboratory</span>
          </button>

          {/* Zone 2: Primary nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {navItems.map((item) => {
              const active = view === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => navigateTo(item.view)}
                  className={`shrink-0 whitespace-nowrap border-b-2 py-5 text-sm font-medium transition-colors ${
                    active
                      ? 'border-[#0D9488] text-[#0F2942]'
                      : 'border-transparent text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: User profile trigger */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex max-w-[200px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-[#0F2942] transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <UserIcon className="h-4 w-4 shrink-0 text-[#0D9488]" />
              <span className="truncate">{user.fullName}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-slate-200 bg-white px-4 py-2 md:hidden"
          >
            {navItems.map((item) => (
              <button
                key={item.view}
                type="button"
                onClick={() => navigateTo(item.view)}
                className={`block w-full rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                  view === item.view
                    ? 'bg-teal-50 text-[#0F766E]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {view === 'dashboard' && (
          <div className="space-y-8">
            {/* Hero banner */}
            <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#0F2942]">
              <img
                src={BANNER_IMAGE}
                alt="Precision optical rail and lenses on a modern laboratory bench"
                referrerPolicy="no-referrer"
                className="h-56 w-full object-cover opacity-85 sm:h-64"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B1F33]/92 via-[#0B1F33]/72 to-[#0B1F33]/35" />
              <div className="absolute inset-0 flex flex-col justify-center px-6 py-8 sm:px-10">
                <p className="text-xs font-medium text-teal-200">
                  {user.occupation}
                </p>
                <h1 className="mt-1.5 max-w-xl text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Welcome back, {user.fullName}
                </h1>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-200">
                  Select an experiment module below to run interactive
                  simulations, log readings, generate graphs, and export lab
                  reports.
                </p>
              </div>
            </section>

            {/* Full-width KPI summary row */}
            <section
              aria-label="Laboratory summary"
              className="grid grid-cols-2 gap-4 lg:grid-cols-4"
            >
              {[
                { label: 'Experiment Modules', value: String(EXPERIMENTS.length) },
                {
                  label: 'Recorded Observations',
                  value: String(totalObservations),
                },
                {
                  label: 'Saved Lab Reports',
                  value: String(labState.reports.length),
                },
                {
                  label: 'Viva Questions Checked',
                  value: `${answeredCount} / ${VIVA_QUESTIONS.length}`,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-4"
                >
                  <p className="text-xs font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F2942]">
                    {stat.value}
                  </p>
                </div>
              ))}
            </section>

            {/* Experiment modules grid */}
            <section className="space-y-4">
              <div className="flex items-end justify-between">
                <h2 className="text-lg font-semibold text-[#0F2942]">
                  Experiment Modules
                </h2>
                <span className="text-xs text-slate-500">
                  Observation data persists across navigation
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {EXPERIMENTS.map((exp) => {
                  const count = labState.observations[exp.id].length;
                  return (
                    <article
                      key={exp.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-shadow duration-150 hover:shadow-sm"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono">{exp.code}</span>
                          <span aria-hidden="true">·</span>
                          <span>{exp.discipline}</span>
                          <span aria-hidden="true">·</span>
                          <span>{exp.duration}</span>
                        </div>
                        <h3 className="text-base font-semibold text-[#0F2942]">
                          {exp.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {exp.summary}
                        </p>
                        <p className="rounded-md bg-slate-50 px-3 py-2 font-mono text-xs text-[#0F2942]">
                          {exp.formula}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                        <span className="font-mono text-xs tabular-nums text-slate-500">
                          {count} reading{count === 1 ? '' : 's'}
                        </span>
                        <button
                          type="button"
                          onClick={() => openExperiment(exp.id)}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488] transition-colors hover:text-[#0F766E]"
                        >
                          <span>Launch</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {view === 'experiment' && (
          <ExperimentWorkspace
            experimentId={activeExperiment}
            user={user}
            observations={labState.observations[activeExperiment]}
            answeredViva={labState.answeredViva}
            onBack={() => navigateTo('dashboard')}
            onAddObservation={handleAddObservation}
            onDeleteObservation={(rowId) =>
              handleDeleteObservation(activeExperiment, rowId)
            }
            onClearObservations={() => handleClearObservations(activeExperiment)}
            onSaveReport={handleSaveReport}
            onAnswerViva={handleAnswerViva}
          />
        )}

        {view === 'history' && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-4">
              <h1 className="text-2xl font-semibold tracking-tight text-[#0F2942]">
                Experiment History &amp; Reports
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Review saved laboratory reports, inspect recorded tables, or
                export CSV files.
              </p>
            </div>

            {labState.reports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <p className="text-base font-medium text-[#0F2942]">
                  No saved reports yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Run any experiment module, record observations, and click Save
                  Report.
                </p>
                <button
                  type="button"
                  onClick={() => openExperiment('ohms-law')}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163A5F]"
                >
                  <span>Open First Experiment</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {labState.reports.map((report) => (
                  <article
                    key={report.id}
                    className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>
                          {new Date(report.generatedAt).toLocaleString()}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{report.userName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{report.observations.length} rows</span>
                      </div>
                      <h2 className="text-base font-semibold text-[#0F2942]">
                        {report.experimentTitle}
                      </h2>
                      <p className="text-sm text-slate-600">{report.summary}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedReport(report)}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50"
                      >
                        View Report
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportReportCsv(report)}
                        disabled={report.observations.length === 0}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>CSV</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'resources' && (
          <div className="space-y-10">
            <div className="border-b border-slate-200 pb-4">
              <h1 className="text-2xl font-semibold tracking-tight text-[#0F2942]">
                Learning Resources &amp; Viva Bank
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Reference equations, methodology notes, practice questions, and
                Firebase configuration documentation.
              </p>
            </div>

            <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {LEARNING_RESOURCES.map((res) => (
                <article
                  key={res.title}
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-6"
                >
                  <p className="text-xs font-medium text-[#0D9488]">
                    {res.category}
                  </p>
                  <h2 className="text-base font-semibold text-[#0F2942]">
                    {res.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {res.summary}
                  </p>
                  <p className="rounded-md bg-slate-50 px-3 py-2 font-mono text-xs text-[#0F2942]">
                    {res.formula}
                  </p>
                </article>
              ))}
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-[#0F2942]">
                All Viva Questions
              </h2>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {VIVA_QUESTIONS.map((q) => {
                  const selected = labState.answeredViva[q.id];
                  const isCorrect = selected === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
                    >
                      <p className="text-sm font-semibold text-[#0F2942]">
                        {q.question}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, idx) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleAnswerViva(q.id, idx)}
                            className={`block w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                              selected === undefined
                                ? 'border-slate-200 text-slate-700 hover:border-slate-300'
                                : idx === q.correctIndex
                                  ? 'border-[#0D9488] bg-teal-50 text-[#0F766E]'
                                  : selected === idx
                                    ? 'border-red-300 bg-red-50 text-red-800'
                                    : 'border-slate-100 text-slate-500'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                      {selected !== undefined && (
                        <p className="flex items-start gap-1.5 text-xs text-slate-600">
                          {isCorrect ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
                          ) : (
                            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                          )}
                          <span>{q.explanation}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-[#0F2942]">
                Firebase Configuration &amp; Security Reference
              </h2>
              <FirebaseConfigGuide />
            </section>
          </div>
        )}
      </main>

      {/* Report preview modal */}
      {selectedReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F33]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Laboratory report preview"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-medium text-[#0D9488]">
                  Laboratory Report
                </p>
                <h2 className="mt-1 text-xl font-semibold text-[#0F2942]">
                  {selectedReport.experimentTitle}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedReport.userName} · {selectedReport.userOccupation} ·{' '}
                  {selectedReport.userEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {selectedReport.metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg bg-slate-50 px-3 py-2.5"
                >
                  <p className="text-[11px] text-slate-500">{m.label}</p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#0F2942]">
                    {m.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Report</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163A5F]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean footer */}
      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>Virtual Laboratory</span>
          <span>Signed in as {user.email}</span>
        </div>
      </footer>
    </div>
  );
}
