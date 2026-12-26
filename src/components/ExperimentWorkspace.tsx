import { useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  Download,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  EXPERIMENTS,
  VIVA_QUESTIONS,
  exportObservationsToCsv,
} from '../data/experiments';
import type {
  ExperimentId,
  LabUser,
  ObservationRow,
  SavedReport,
} from '../types/lab';

interface ExperimentWorkspaceProps {
  experimentId: ExperimentId;
  user: LabUser;
  observations: ObservationRow[];
  answeredViva: Record<string, number>;
  onBack: () => void;
  onAddObservation: (row: ObservationRow) => void;
  onDeleteObservation: (rowId: string) => void;
  onClearObservations: () => void;
  onSaveReport: (report: SavedReport) => void;
  onAnswerViva: (questionId: string, optionIndex: number) => void;
}

function calculateTitrationPh(
  acidConcM: number,
  acidVolMl: number,
  baseConcM: number,
  baseVolMl: number
): number {
  const nAcid = acidConcM * (acidVolMl / 1000);
  const nBase = baseConcM * (baseVolMl / 1000);
  const totalVolL = (acidVolMl + baseVolMl) / 1000;
  const diff = nAcid - nBase;

  if (Math.abs(diff) < 1e-10) {
    return 7.0;
  }
  if (diff > 0) {
    const hConc = diff / totalVolL;
    return Math.max(0, Math.min(14, -Math.log10(hConc)));
  }
  const ohConc = Math.abs(diff) / totalVolL;
  return Math.max(0, Math.min(14, 14 + Math.log10(ohConc)));
}

function getIndicatorColor(ph: number): string {
  if (ph < 8.1) return '#E0F2FE';
  if (ph < 8.6) return '#FCE7F3';
  if (ph < 9.4) return '#F472B6';
  return '#DB2777';
}

export function ExperimentWorkspace({
  experimentId,
  user,
  observations,
  answeredViva,
  onBack,
  onAddObservation,
  onDeleteObservation,
  onClearObservations,
  onSaveReport,
  onAnswerViva,
}: ExperimentWorkspaceProps) {
  const meta = EXPERIMENTS.find((e) => e.id === experimentId) ?? EXPERIMENTS[0];
  const [activeTab, setActiveTab] = useState<'simulation' | 'procedure' | 'viva'>(
    'simulation'
  );
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  // Ohm's Law state
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(100);
  const currentMa = (voltage / resistance) * 1000;
  const currentA = voltage / resistance;
  const powerW = voltage * currentA;

  // Pendulum state
  const [lengthM, setLengthM] = useState(1.0);
  const [gravity, setGravity] = useState(9.81);
  const periodS = 2 * Math.PI * Math.sqrt(lengthM / gravity);
  const periodSq = periodS * periodS;

  // Titration state
  const [acidConc, setAcidConc] = useState(0.1);
  const [titrantVolMl, setTitrantVolMl] = useState(12.0);
  const acidVolMl = 25.0;
  const baseConc = 0.1;
  const equivalenceVol = (acidConc * acidVolMl) / baseConc;
  const currentPh = calculateTitrationPh(
    acidConc,
    acidVolMl,
    baseConc,
    titrantVolMl
  );

  const moduleViva = useMemo(
    () => VIVA_QUESTIONS.filter((q) => q.experimentId === experimentId),
    [experimentId]
  );

  const handleRecord = () => {
    const now = new Date();
    const id = `${experimentId}-${now.getTime()}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const timestamp = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    if (experimentId === 'ohms-law') {
      onAddObservation({
        id,
        experimentId,
        timestamp,
        values: {
          voltage: Number(voltage.toFixed(2)),
          resistance: Number(resistance.toFixed(0)),
          currentMa: Number(currentMa.toFixed(2)),
          powerMw: Number((powerW * 1000).toFixed(1)),
        },
      });
    } else if (experimentId === 'pendulum') {
      onAddObservation({
        id,
        experimentId,
        timestamp,
        values: {
          lengthM: Number(lengthM.toFixed(2)),
          gravity: Number(gravity.toFixed(2)),
          periodS: Number(periodS.toFixed(3)),
          periodSq: Number(periodSq.toFixed(3)),
        },
      });
    } else {
      onAddObservation({
        id,
        experimentId,
        timestamp,
        values: {
          acidConc: Number(acidConc.toFixed(2)),
          titrantVolMl: Number(titrantVolMl.toFixed(1)),
          ph: Number(currentPh.toFixed(2)),
          region:
            titrantVolMl < equivalenceVol - 0.3
              ? 'Acidic'
              : titrantVolMl > equivalenceVol + 0.3
                ? 'Basic'
                : 'Equivalence',
        },
      });
    }
  };

  const handleReset = () => {
    if (experimentId === 'ohms-law') {
      setVoltage(12);
      setResistance(100);
    } else if (experimentId === 'pendulum') {
      setLengthM(1.0);
      setGravity(9.81);
    } else {
      setAcidConc(0.1);
      setTitrantVolMl(12.0);
    }
  };

  const handleExportCsv = () => {
    if (observations.length === 0) return;
    if (experimentId === 'ohms-law') {
      exportObservationsToCsv(
        meta.title,
        ['Time', 'Voltage (V)', 'Resistance (Ohm)', 'Current (mA)', 'Power (mW)'],
        observations.map((r) => [
          r.timestamp,
          r.values.voltage,
          r.values.resistance,
          r.values.currentMa,
          r.values.powerMw,
        ])
      );
    } else if (experimentId === 'pendulum') {
      exportObservationsToCsv(
        meta.title,
        ['Time', 'Length (m)', 'Gravity (m/s^2)', 'Period T (s)', 'T^2 (s^2)'],
        observations.map((r) => [
          r.timestamp,
          r.values.lengthM,
          r.values.gravity,
          r.values.periodS,
          r.values.periodSq,
        ])
      );
    } else {
      exportObservationsToCsv(
        meta.title,
        ['Time', 'HCl Conc. (M)', 'NaOH Added (mL)', 'pH', 'Solution State'],
        observations.map((r) => [
          r.timestamp,
          r.values.acidConc,
          r.values.titrantVolMl,
          r.values.ph,
          r.values.region,
        ])
      );
    }
  };

  const handleSaveReport = () => {
    const metrics =
      experimentId === 'ohms-law'
        ? [
            { label: 'Last Voltage', value: `${voltage.toFixed(1)} V` },
            { label: 'Resistance', value: `${resistance} Ω` },
            { label: 'Calculated Current', value: `${currentMa.toFixed(2)} mA` },
            { label: 'Power', value: `${(powerW * 1000).toFixed(1)} mW` },
          ]
        : experimentId === 'pendulum'
          ? [
              { label: 'String Length', value: `${lengthM.toFixed(2)} m` },
              { label: 'Gravity (g)', value: `${gravity.toFixed(2)} m/s²` },
              { label: 'Period (T)', value: `${periodS.toFixed(3)} s` },
              { label: 'T² Value', value: `${periodSq.toFixed(3)} s²` },
            ]
          : [
              { label: 'HCl Concentration', value: `${acidConc.toFixed(2)} M` },
              { label: 'NaOH Added', value: `${titrantVolMl.toFixed(1)} mL` },
              { label: 'Measured pH', value: currentPh.toFixed(2) },
              {
                label: 'Equivalence Vol.',
                value: `${equivalenceVol.toFixed(1)} mL`,
              },
            ];

    onSaveReport({
      id: `rpt-${Date.now()}`,
      experimentId,
      experimentTitle: meta.title,
      generatedAt: new Date().toISOString(),
      userName: user.fullName,
      userEmail: user.email,
      userOccupation: user.occupation,
      summary: `${observations.length} observation${
        observations.length === 1 ? '' : 's'
      } recorded under ${meta.code}.`,
      observations: [...observations],
      metrics,
    });
    setReportNotice('Report saved to Experiment History.');
    window.setTimeout(() => setReportNotice(null), 3000);
  };

  // Theoretical + recorded chart datasets
  const chartData = useMemo(() => {
    if (experimentId === 'ohms-law') {
      if (observations.length > 0) {
        return [...observations]
          .map((o) => ({
            x: Number(o.values.voltage),
            y: Number(o.values.currentMa),
          }))
          .sort((a, b) => a.x - b.x);
      }
      return Array.from({ length: 7 }, (_, i) => {
        const v = i * 4;
        return { x: v, y: Number(((v / resistance) * 1000).toFixed(2)) };
      });
    }

    if (experimentId === 'pendulum') {
      if (observations.length > 0) {
        return [...observations]
          .map((o) => ({
            x: Number(o.values.lengthM),
            y: Number(o.values.periodSq),
          }))
          .sort((a, b) => a.x - b.x);
      }
      return Array.from({ length: 9 }, (_, i) => {
        const l = Number((0.2 + i * 0.225).toFixed(2));
        const t = 2 * Math.PI * Math.sqrt(l / gravity);
        return { x: l, y: Number((t * t).toFixed(2)) };
      });
    }

    const pts: { x: number; y: number }[] = [];
    for (let v = 0; v <= 50; v += 2) {
      pts.push({
        x: v,
        y: Number(calculateTitrationPh(acidConc, acidVolMl, baseConc, v).toFixed(2)),
      });
    }
    return pts;
  }, [experimentId, observations, resistance, gravity, acidConc]);

  const flowDuration = `${Math.max(0.28, Math.min(3.5, 180 / Math.max(currentMa, 10))).toFixed(2)}s`;
  const pendulumDuration = `${Math.max(0.9, Math.min(4.5, periodS)).toFixed(2)}s`;
  const pendulumArmPx = 56 + ((lengthM - 0.2) / 1.8) * 104;

  return (
    <div className="space-y-6">
      {/* Header strip */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-[#0F2942]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </button>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono">{meta.code}</span>
            <span aria-hidden="true">·</span>
            <span>{meta.discipline}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{meta.formula}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F2942]">
            {meta.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={observations.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2942] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleSaveReport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#163A5F]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Save Report</span>
          </button>
        </div>
      </div>

      {reportNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm text-teal-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
          <span>{reportNotice}</span>
        </div>
      )}

      {/* Workspace sub-tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        {(
          [
            { id: 'simulation', label: 'Simulation & Graph' },
            { id: 'procedure', label: 'Objective & Procedure' },
            { id: 'viva', label: `Viva Questions (${moduleViva.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-[#0D9488] text-[#0F2942]'
                : 'border-transparent text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'simulation' && (
        <div className="space-y-8">
          {/* Two-zone sandbox */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Interactive Apparatus Stage */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F2942]">
                  Interactive Apparatus
                </h2>
                <span className="font-mono text-xs text-slate-500">
                  {meta.formula}
                </span>
              </div>

              <div className="flex min-h-[240px] items-center justify-center rounded-lg border border-slate-200 bg-white p-4">
                {experimentId === 'ohms-law' && (
                  <svg
                    viewBox="0 0 380 200"
                    className="h-52 w-full max-w-[420px]"
                    role="img"
                    aria-label="Series DC circuit with voltage source, ammeter, and resistor"
                  >
                    {/* Wire loop */}
                    <rect
                      x="54"
                      y="38"
                      width="272"
                      height="124"
                      rx="10"
                      fill="none"
                      stroke="#CBD5E1"
                      strokeWidth="4"
                    />
                    <rect
                      x="54"
                      y="38"
                      width="272"
                      height="124"
                      rx="10"
                      fill="none"
                      stroke={voltage > 0 ? '#0D9488' : '#94A3B8'}
                      strokeWidth="2.5"
                      strokeDasharray="8 6"
                      className={voltage > 0 ? 'animate-electron-flow' : ''}
                      style={
                        { '--flow-duration': flowDuration } as CSSProperties
                      }
                    />
                    {/* Battery */}
                    <rect x="34" y="76" width="40" height="48" fill="white" />
                    <line
                      x1="40"
                      y1="86"
                      x2="68"
                      y2="86"
                      stroke="#0F2942"
                      strokeWidth="3.5"
                    />
                    <line
                      x1="46"
                      y1="100"
                      x2="62"
                      y2="100"
                      stroke="#0F2942"
                      strokeWidth="2"
                    />
                    <line
                      x1="40"
                      y1="114"
                      x2="68"
                      y2="114"
                      stroke="#0F2942"
                      strokeWidth="3.5"
                    />
                    <text
                      x="54"
                      y="142"
                      textAnchor="middle"
                      className="fill-[#0F2942] font-mono text-[11px] font-semibold"
                    >
                      {voltage.toFixed(1)} V
                    </text>

                    {/* Ammeter */}
                    <circle
                      cx="190"
                      cy="38"
                      r="22"
                      fill="white"
                      stroke="#0F2942"
                      strokeWidth="2.5"
                    />
                    <text
                      x="190"
                      y="36"
                      textAnchor="middle"
                      className="fill-[#0D9488] font-mono text-[10px] font-semibold"
                    >
                      {currentMa.toFixed(1)}
                    </text>
                    <text
                      x="190"
                      y="47"
                      textAnchor="middle"
                      className="fill-slate-500 font-mono text-[8px]"
                    >
                      mA
                    </text>

                    {/* Resistor */}
                    <rect
                      x="145"
                      y="146"
                      width="90"
                      height="32"
                      rx="4"
                      fill="#0F2942"
                    />
                    <text
                      x="190"
                      y="166"
                      textAnchor="middle"
                      className="fill-white font-mono text-[11px] font-semibold"
                    >
                      R = {resistance} Ω
                    </text>
                    {/* Label */}
                    <text
                      x="190"
                      y="104"
                      textAnchor="middle"
                      className="fill-slate-500 font-mono text-[11px]"
                    >
                      P = {(powerW * 1000).toFixed(1)} mW
                    </text>
                  </svg>
                )}

                {experimentId === 'pendulum' && (
                  <svg
                    viewBox="0 0 300 220"
                    className="h-56 w-full max-w-[320px]"
                    role="img"
                    aria-label="Simple pendulum oscillating under gravity"
                  >
                    {/* Support beam */}
                    <line
                      x1="80"
                      y1="24"
                      x2="220"
                      y2="24"
                      stroke="#0F2942"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                    <line
                      x1="150"
                      y1="24"
                      x2="150"
                      y2="200"
                      stroke="#E2E8F0"
                      strokeDasharray="4 4"
                      strokeWidth="1.5"
                    />
                    <g
                      className="animate-pendulum"
                      style={
                        {
                          '--pendulum-period': pendulumDuration,
                        } as CSSProperties
                      }
                    >
                      <line
                        x1="150"
                        y1="24"
                        x2="150"
                        y2={24 + pendulumArmPx}
                        stroke="#0F2942"
                        strokeWidth="2"
                      />
                      <circle
                        cx="150"
                        cy={24 + pendulumArmPx}
                        r="14"
                        fill="#0D9488"
                        stroke="#0F2942"
                        strokeWidth="2"
                      />
                    </g>
                    <text
                      x="150"
                      y="212"
                      textAnchor="middle"
                      className="fill-slate-500 font-mono text-[11px]"
                    >
                      L = {lengthM.toFixed(2)} m · g = {gravity.toFixed(2)} m/s²
                    </text>
                  </svg>
                )}

                {experimentId === 'titration' && (
                  <svg
                    viewBox="0 0 300 220"
                    className="h-56 w-full max-w-[320px]"
                    role="img"
                    aria-label="Burette dispensing NaOH into Erlenmeyer flask with indicator"
                  >
                    {/* Stand */}
                    <line
                      x1="60"
                      y1="16"
                      x2="60"
                      y2="204"
                      stroke="#0F2942"
                      strokeWidth="4"
                    />
                    <line
                      x1="36"
                      y1="204"
                      x2="230"
                      y2="204"
                      stroke="#0F2942"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <line
                      x1="60"
                      y1="42"
                      x2="150"
                      y2="42"
                      stroke="#64748B"
                      strokeWidth="3"
                    />
                    {/* Burette tube */}
                    <rect
                      x="140"
                      y="18"
                      width="20"
                      height="96"
                      rx="3"
                      fill="#F8FAFC"
                      stroke="#0F2942"
                      strokeWidth="2"
                    />
                    <rect
                      x="142"
                      y={22 + (titrantVolMl / 50) * 86}
                      width="16"
                      height={Math.max(4, 90 - (titrantVolMl / 50) * 86)}
                      fill="#BAE6FD"
                    />
                    <line
                      x1="150"
                      y1="114"
                      x2="150"
                      y2="132"
                      stroke="#0F2942"
                      strokeWidth="2"
                    />
                    {/* Flask */}
                    <path
                      d="M138 134 L162 134 L188 196 C190 200 186 202 182 202 L118 202 C114 202 110 200 112 196 Z"
                      fill="white"
                      stroke="#0F2942"
                      strokeWidth="2"
                    />
                    <path
                      d="M126 168 L174 168 L186 196 C188 199 185 200 181 200 L119 200 C115 200 112 199 114 196 Z"
                      fill={getIndicatorColor(currentPh)}
                    />
                    <text
                      x="228"
                      y="90"
                      textAnchor="middle"
                      className="fill-[#0F2942] font-mono text-[11px] font-semibold"
                    >
                      pH {currentPh.toFixed(2)}
                    </text>
                    <text
                      x="228"
                      y="106"
                      textAnchor="middle"
                      className="fill-slate-500 font-mono text-[10px]"
                    >
                      {titrantVolMl.toFixed(1)} mL NaOH
                    </text>
                  </svg>
                )}
              </div>

              {/* Calculated live readout strip */}
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-200 pt-4">
                {experimentId === 'ohms-law' && (
                  <>
                    <div>
                      <p className="text-xs text-slate-500">Current (I)</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#0F2942]">
                        {currentMa.toFixed(2)} mA
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Power (P)</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#0F2942]">
                        {(powerW * 1000).toFixed(1)} mW
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Conductance</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#0D9488]">
                        {(1000 / resistance).toFixed(1)} mS
                      </p>
                    </div>
                  </>
                )}
                {experimentId === 'pendulum' && (
                  <>
                    <div>
                      <p className="text-xs text-slate-500">Period (T)</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#0F2942]">
                        {periodS.toFixed(3)} s
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Squared (T²)</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#0F2942]">
                        {periodSq.toFixed(3)} s²
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Frequency</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#0D9488]">
                        {(1 / periodS).toFixed(2)} Hz
                      </p>
                    </div>
                  </>
                )}
                {experimentId === 'titration' && (
                  <>
                    <div>
                      <p className="text-xs text-slate-500">Solution pH</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#0F2942]">
                        {currentPh.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Equivalence Pt.</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#0F2942]">
                        {equivalenceVol.toFixed(1)} mL
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Region</p>
                      <p className="text-lg font-semibold text-[#0D9488]">
                        {titrantVolMl < equivalenceVol - 0.3
                          ? 'Acidic'
                          : titrantVolMl > equivalenceVol + 0.3
                            ? 'Basic'
                            : 'Neutral'}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Control Deck */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <div className="space-y-6">
                <h2 className="text-sm font-semibold text-[#0F2942]">
                  Instrument Controls
                </h2>

                {experimentId === 'ohms-law' && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ctrl-voltage" className="font-medium text-[#0F2942]">
                          Source Voltage
                        </label>
                        <span className="font-mono font-semibold tabular-nums text-[#0D9488]">
                          {voltage.toFixed(1)} V
                        </span>
                      </div>
                      <input
                        id="ctrl-voltage"
                        type="range"
                        min="0"
                        max="24"
                        step="0.5"
                        value={voltage}
                        onChange={(e) => setVoltage(Number(e.target.value))}
                        className="w-full accent-[#0D9488]"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ctrl-resistance" className="font-medium text-[#0F2942]">
                          Load Resistance
                        </label>
                        <span className="font-mono font-semibold tabular-nums text-[#0D9488]">
                          {resistance} Ω
                        </span>
                      </div>
                      <input
                        id="ctrl-resistance"
                        type="range"
                        min="10"
                        max="500"
                        step="10"
                        value={resistance}
                        onChange={(e) => setResistance(Number(e.target.value))}
                        className="w-full accent-[#0D9488]"
                      />
                    </div>
                  </div>
                )}

                {experimentId === 'pendulum' && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ctrl-length" className="font-medium text-[#0F2942]">
                          String Length (L)
                        </label>
                        <span className="font-mono font-semibold tabular-nums text-[#0D9488]">
                          {lengthM.toFixed(2)} m
                        </span>
                      </div>
                      <input
                        id="ctrl-length"
                        type="range"
                        min="0.2"
                        max="2.0"
                        step="0.05"
                        value={lengthM}
                        onChange={(e) => setLengthM(Number(e.target.value))}
                        className="w-full accent-[#0D9488]"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ctrl-gravity" className="font-medium text-[#0F2942]">
                          Gravity (g)
                        </label>
                        <span className="font-mono font-semibold tabular-nums text-[#0D9488]">
                          {gravity.toFixed(2)} m/s²
                        </span>
                      </div>
                      <input
                        id="ctrl-gravity"
                        type="range"
                        min="1.6"
                        max="24.8"
                        step="0.01"
                        value={gravity}
                        onChange={(e) => setGravity(Number(e.target.value))}
                        className="w-full accent-[#0D9488]"
                      />
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {[
                          { label: 'Moon', val: 1.62 },
                          { label: 'Mars', val: 3.72 },
                          { label: 'Earth', val: 9.81 },
                          { label: 'Jupiter', val: 24.79 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setGravity(preset.val)}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                              Math.abs(gravity - preset.val) < 0.05
                                ? 'border-[#0D9488] bg-teal-50 text-[#0F766E]'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {experimentId === 'titration' && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ctrl-titrant" className="font-medium text-[#0F2942]">
                          NaOH Titrant Added (0.10 M)
                        </label>
                        <span className="font-mono font-semibold tabular-nums text-[#0D9488]">
                          {titrantVolMl.toFixed(1)} mL
                        </span>
                      </div>
                      <input
                        id="ctrl-titrant"
                        type="range"
                        min="0"
                        max="50"
                        step="0.5"
                        value={titrantVolMl}
                        onChange={(e) => setTitrantVolMl(Number(e.target.value))}
                        className="w-full accent-[#0D9488]"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="ctrl-acid" className="font-medium text-[#0F2942]">
                          HCl Analyte Conc. (25 mL)
                        </label>
                        <span className="font-mono font-semibold tabular-nums text-[#0D9488]">
                          {acidConc.toFixed(2)} M
                        </span>
                      </div>
                      <input
                        id="ctrl-acid"
                        type="range"
                        min="0.05"
                        max="0.16"
                        step="0.01"
                        value={acidConc}
                        onChange={(e) => setAcidConc(Number(e.target.value))}
                        className="w-full accent-[#0D9488]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center gap-2.5 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={handleRecord}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0D9488] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Record Reading</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-[#0F2942] transition-colors hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          {/* Graph + Observation Table */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#0F2942]">
                  {experimentId === 'ohms-law'
                    ? 'Current (mA) vs Voltage (V)'
                    : experimentId === 'pendulum'
                      ? 'Period Squared (T²) vs Length (L)'
                      : 'Titration Curve (pH vs NaOH mL)'}
                </h2>
                <span className="text-xs text-slate-500">
                  {experimentId !== 'titration' && observations.length === 0
                    ? 'Theoretical preview'
                    : experimentId === 'titration'
                      ? 'Calculated curve'
                      : `${observations.length} plotted`}
                </span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 8, right: 16, left: 0, bottom: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="x"
                      type="number"
                      domain={['auto', 'auto']}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      label={{
                        value:
                          experimentId === 'ohms-law'
                            ? 'Voltage (V)'
                            : experimentId === 'pendulum'
                              ? 'Length (m)'
                              : 'NaOH Added (mL)',
                        position: 'insideBottom',
                        offset: -10,
                        style: { fontSize: 11, fill: '#475569' },
                      }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      domain={experimentId === 'titration' ? [0, 14] : ['auto', 'auto']}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        borderColor: '#E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    {experimentId === 'titration' && (
                      <ReferenceLine
                        x={equivalenceVol}
                        stroke="#0F2942"
                        strokeDasharray="4 4"
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="y"
                      stroke="#0D9488"
                      strokeWidth={2.5}
                      dot={{ r: experimentId === 'titration' ? 0 : 4, fill: '#0F2942' }}
                      activeDot={{ r: 5, fill: '#0D9488' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F2942]">
                  Observation Table
                </h2>
                {observations.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearObservations}
                    className="text-xs font-medium text-slate-500 transition-colors hover:text-red-600"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {observations.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-6 text-center">
                  <p className="text-sm font-medium text-[#0F2942]">
                    No observations recorded yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Adjust the sliders and click Record Reading to log data
                    points.
                  </p>
                </div>
              ) : (
                <div className="max-h-64 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Time</th>
                        {experimentId === 'ohms-law' && (
                          <>
                            <th className="py-2 pr-3 font-medium">V (V)</th>
                            <th className="py-2 pr-3 font-medium">R (Ω)</th>
                            <th className="py-2 pr-3 font-medium">I (mA)</th>
                            <th className="py-2 pr-3 font-medium">P (mW)</th>
                          </>
                        )}
                        {experimentId === 'pendulum' && (
                          <>
                            <th className="py-2 pr-3 font-medium">L (m)</th>
                            <th className="py-2 pr-3 font-medium">g (m/s²)</th>
                            <th className="py-2 pr-3 font-medium">T (s)</th>
                            <th className="py-2 pr-3 font-medium">T² (s²)</th>
                          </>
                        )}
                        {experimentId === 'titration' && (
                          <>
                            <th className="py-2 pr-3 font-medium">HCl (M)</th>
                            <th className="py-2 pr-3 font-medium">NaOH (mL)</th>
                            <th className="py-2 pr-3 font-medium">pH</th>
                            <th className="py-2 pr-3 font-medium">State</th>
                          </>
                        )}
                        <th className="py-2 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-[#0F2942]">
                      {observations.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 pr-3 text-slate-500">
                            {row.timestamp}
                          </td>
                          {experimentId === 'ohms-law' && (
                            <>
                              <td className="py-2 pr-3">{row.values.voltage}</td>
                              <td className="py-2 pr-3">
                                {row.values.resistance}
                              </td>
                              <td className="py-2 pr-3 font-medium text-[#0D9488]">
                                {row.values.currentMa}
                              </td>
                              <td className="py-2 pr-3">{row.values.powerMw}</td>
                            </>
                          )}
                          {experimentId === 'pendulum' && (
                            <>
                              <td className="py-2 pr-3">{row.values.lengthM}</td>
                              <td className="py-2 pr-3">{row.values.gravity}</td>
                              <td className="py-2 pr-3 font-medium text-[#0D9488]">
                                {row.values.periodS}
                              </td>
                              <td className="py-2 pr-3">{row.values.periodSq}</td>
                            </>
                          )}
                          {experimentId === 'titration' && (
                            <>
                              <td className="py-2 pr-3">{row.values.acidConc}</td>
                              <td className="py-2 pr-3">
                                {row.values.titrantVolMl}
                              </td>
                              <td className="py-2 pr-3 font-medium text-[#0D9488]">
                                {row.values.ph}
                              </td>
                              <td className="py-2 pr-3 font-sans">
                                {row.values.region}
                              </td>
                            </>
                          )}
                          <td className="py-2 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteObservation(row.id)}
                              aria-label="Delete observation row"
                              className="rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'procedure' && (
        <div className="max-w-3xl space-y-6 rounded-xl border border-slate-200 bg-white p-6">
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-[#0F2942]">Objective</h2>
            <p className="text-sm leading-relaxed text-slate-600">
              {meta.objective}
            </p>
          </div>
          <div className="space-y-2 border-t border-slate-100 pt-5">
            <h2 className="text-base font-semibold text-[#0F2942]">
              Governing Formula
            </h2>
            <p className="rounded-lg bg-slate-50 px-4 py-3 font-mono text-sm text-[#0F2942]">
              {meta.formula}
            </p>
          </div>
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <h2 className="text-base font-semibold text-[#0F2942]">
              Step-by-Step Procedure
            </h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
              {meta.procedure.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {activeTab === 'viva' && (
        <div className="max-w-3xl space-y-5">
          {moduleViva.map((q, idx) => {
            const selected = answeredViva[q.id];
            const isCorrect = selected === q.correctIndex;
            return (
              <div
                key={q.id}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
              >
                <p className="text-sm font-semibold text-[#0F2942]">
                  {idx + 1}. {q.question}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const chosen = selected === optIdx;
                    const right = optIdx === q.correctIndex;
                    let cls =
                      'border-slate-200 bg-white text-slate-700 hover:border-slate-300';
                    if (selected !== undefined) {
                      if (right) {
                        cls = 'border-[#0D9488] bg-teal-50 text-[#0F766E]';
                      } else if (chosen) {
                        cls = 'border-red-300 bg-red-50 text-red-800';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onAnswerViva(q.id, optIdx)}
                        className={`rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {selected !== undefined && (
                  <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                    {isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    )}
                    <span>
                      <strong>{isCorrect ? 'Correct.' : 'Review:'}</strong>{' '}
                      {q.explanation}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
