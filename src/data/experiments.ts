import type { ExperimentId, VivaQuestion } from '../types/lab';

export interface ExperimentMeta {
  id: ExperimentId;
  code: string;
  discipline: string;
  title: string;
  summary: string;
  formula: string;
  duration: string;
  objective: string;
  procedure: string[];
}

export const EXPERIMENTS: ExperimentMeta[] = [
  {
    id: 'ohms-law',
    code: 'PHY-101',
    discipline: 'Electrical Physics',
    title: "Ohm's Law & Circuit Analysis",
    summary:
      'Vary DC source voltage and load resistance to measure current, dissipate power, and verify linear V–I proportionality.',
    formula: 'V = I × R   |   P = V × I',
    duration: '15 min',
    objective:
      'Verify the linear relationship between voltage and current across an ohmic resistor and determine power dissipation.',
    procedure: [
      'Select a fixed resistance value (for example, 100 Ω).',
      'Increase the source voltage in steady steps from 2 V to 20 V.',
      'Record each observation row to populate the V–I data table.',
      'Inspect the plotted V–I curve and verify the constant slope I / V = 1 / R.',
      'Export observations as CSV or save a formatted laboratory report.',
    ],
  },
  {
    id: 'pendulum',
    code: 'PHY-104',
    discipline: 'Classical Mechanics',
    title: 'Simple Pendulum & Gravity',
    summary:
      'Adjust suspension length and gravitational field strength to determine oscillation period and plot T² versus length.',
    formula: 'T = 2π √(L / g)',
    duration: '20 min',
    objective:
      'Measure the dependence of a simple pendulum’s time period on its length and compute gravitational acceleration g.',
    procedure: [
      'Choose a gravitational preset (Earth, Moon, Mars) or set a custom value.',
      'Adjust string length from 0.4 m up to 1.8 m in incremental steps.',
      'Record multiple trials so the T² vs L graph forms a straight line.',
      'Compare the calculated slope 4π² / g with the reference gravity.',
    ],
  },
  {
    id: 'titration',
    code: 'CHM-202',
    discipline: 'Analytical Chemistry',
    title: 'Acid–Base Titration Curve',
    summary:
      'Titrate strong acid (HCl) with standardized NaOH, track phenolphthalein color change, and locate the equivalence point.',
    formula: 'HCl + NaOH → NaCl + H₂O',
    duration: '25 min',
    objective:
      'Plot a strong acid–strong base titration curve and accurately identify the stoichiometric equivalence point at pH 7.0.',
    procedure: [
      'Set the analyte concentration of HCl (default 0.10 M, 25 mL flask).',
      'Add NaOH titrant gradually using the volume control slider.',
      'Record observations frequently between 22 mL and 28 mL near the steep jump.',
      'Identify the equivalence volume where the indicator transitions past pale pink.',
    ],
  },
];

export const VIVA_QUESTIONS: VivaQuestion[] = [
  {
    id: 'ohm-1',
    experimentId: 'ohms-law',
    question:
      'What happens to the current through an ohmic resistor if the applied voltage is doubled while resistance stays constant?',
    options: [
      'Current becomes half',
      'Current doubles',
      'Current remains unchanged',
      'Current quadruples',
    ],
    correctIndex: 1,
    explanation:
      'Because I = V / R, current is directly proportional to voltage when resistance and temperature remain constant.',
  },
  {
    id: 'ohm-2',
    experimentId: 'ohms-law',
    question:
      'For a fixed resistance R, doubling the voltage causes power dissipation P to change by what factor?',
    options: ['2×', '3×', '4×', '0.5×'],
    correctIndex: 2,
    explanation:
      'Power follows P = V² / R, so doubling V multiplies dissipated power by 2² = 4.',
  },
  {
    id: 'pend-1',
    experimentId: 'pendulum',
    question:
      'Which physical quantity determines the time period of an ideal simple pendulum for small angles?',
    options: [
      'Bob mass and material',
      'Length and gravitational acceleration',
      'Release amplitude alone',
      'Barometric pressure',
    ],
    correctIndex: 1,
    explanation:
      'For small oscillations, T = 2π√(L / g). The mass of the bob cancels out of the equation of motion.',
  },
  {
    id: 'pend-2',
    experimentId: 'pendulum',
    question:
      'If a pendulum is moved from Earth (9.81 m/s²) to the Moon (1.62 m/s²), how does its period change?',
    options: [
      'It swings slower (longer period)',
      'It swings faster (shorter period)',
      'It stays identical',
      'It stops oscillating',
    ],
    correctIndex: 0,
    explanation:
      'Lower gravitational acceleration decreases the restoring force, increasing T inversely with √g.',
  },
  {
    id: 'tit-1',
    experimentId: 'titration',
    question:
      'What is the theoretical pH at the equivalence point of a strong acid (HCl) titrated with a strong base (NaOH)?',
    options: ['pH 4.5', 'pH 7.0', 'pH 8.8', 'pH 11.2'],
    correctIndex: 1,
    explanation:
      'The resulting NaCl solution is neutral at 25 °C because neither Na⁺ nor Cl⁻ hydrolyzes water.',
  },
  {
    id: 'tit-2',
    experimentId: 'titration',
    question:
      'Why does phenolphthalein turn faintly pink just past the equivalence point?',
    options: [
      'It reacts with dissolved oxygen',
      'It shifts from colorless to pink in basic conditions (pH ~8.2–10)',
      'It precipitates sodium chloride crystals',
      'It measures temperature changes in the flask',
    ],
    correctIndex: 1,
    explanation:
      'A single drop of excess NaOH pushes the sharp titration curve above pH 8.2, turning phenolphthalein pink.',
  },
];

export const LEARNING_RESOURCES = [
  {
    title: 'Measurement Uncertainty & Error Analysis',
    category: 'General Methodology',
    summary:
      'How to minimize systematic bias, take repeat readings, and calculate percentage error against theoretical constants.',
    formula: '% Error = |Measured − Theoretical| / Theoretical × 100',
  },
  {
    title: 'Linear Regression on Experimental Graphs',
    category: 'Data Visualization',
    summary:
      'Interpreting slope and intercept for V–I plots (1/R) and T²–L pendulum plots (4π²/g) using least-squares trend analysis.',
    formula: 'y = mx + c',
  },
  {
    title: 'Acid–Base Stoichiometry Reference',
    category: 'Analytical Chemistry',
    summary:
      'Calculating unknown molarity using C₁V₁ = C₂V₂ at the equivalence point for monoprotic titrations.',
    formula: 'C₁V₁ = C₂V₂',
  },
  {
    title: 'Laboratory Safety & Documentation Checklist',
    category: 'Best Practice',
    summary:
      'Standard guidelines for recording instrument units, ambient conditions, significant figures, and reproducible procedures.',
    formula: 'Units · Sig. Figs · Trials',
  },
];

export function exportObservationsToCsv(
  experimentTitle: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  const blob = new Blob([csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = experimentTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.setAttribute('download', `${slug}-observations.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
