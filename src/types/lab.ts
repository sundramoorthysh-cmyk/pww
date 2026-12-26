export const OCCUPATION_OPTIONS = [
  'Student',
  'Faculty',
  'Research Scholar',
  'Lab Technician',
  'Other',
] as const;

export type OccupationOption = (typeof OCCUPATION_OPTIONS)[number];

export interface LabUser {
  userId: string;
  fullName: string;
  email: string;
  occupation: string;
  createdAt: string;
}

export interface RegistrationInput {
  fullName: string;
  email: string;
  occupation: OccupationOption | '';
  customOccupation?: string;
}

export interface ValidationErrors {
  fullName?: string;
  email?: string;
  occupation?: string;
  customOccupation?: string;
}

export type ExperimentId = 'ohms-law' | 'pendulum' | 'titration';

export type AppView = 'dashboard' | 'experiment' | 'history' | 'resources';

export interface ObservationRow {
  id: string;
  experimentId: ExperimentId;
  timestamp: string;
  values: Record<string, number | string>;
}

export interface SavedReport {
  id: string;
  experimentId: ExperimentId;
  experimentTitle: string;
  generatedAt: string;
  userName: string;
  userEmail: string;
  userOccupation: string;
  summary: string;
  observations: ObservationRow[];
  metrics: { label: string; value: string }[];
}

export interface VivaQuestion {
  id: string;
  experimentId: ExperimentId;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LabUserState {
  observations: Record<ExperimentId, ObservationRow[]>;
  reports: SavedReport[];
  answeredViva: Record<string, number>;
}
