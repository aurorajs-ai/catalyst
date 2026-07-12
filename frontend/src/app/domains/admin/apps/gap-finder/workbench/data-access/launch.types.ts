/**
 * Types for the V2 "Lanzar estudio" launch view (add-gap-finder-study-pipeline, design D4/D8).
 */
import type {
  GapFinderStudyRunCurrentStepEnum,
  GapFinderStudyRunStatusEnum,
} from '@src/src/app/aurora.types';

export interface LaunchStudyPeerOverrides {
  add?: string[];
  remove?: string[];
}

/** The subset of `study_run` fields `deriveStepperState` needs — a polling snapshot. */
export interface StudyRunSnapshot {
  status: GapFinderStudyRunStatusEnum;
  currentStep: GapFinderStudyRunCurrentStepEnum | null;
  studyId: string | null;
  error: string | null;
}

/** The 6 design-fixed visual steps (design D4/D8) — order is the render order. */
export type StepId = 'fundamentals' | 'peers' | 'valuation' | 'sentiment' | 'report' | 'quality';

export type StepVisualState = 'pending' | 'active' | 'done' | 'error' | 'future-capability';

export interface StepperStep {
  readonly id: StepId;
  readonly state: StepVisualState;
}

/** Pure derived view of a `study_run` for `PipelineStepper` (design D4). */
export interface StepperState {
  readonly steps: readonly StepperStep[];
  readonly status: 'queued' | 'running' | 'done' | 'failed';
  /** 0-100, over the 4 REAL-backed steps only (fundamentals/peers/valuation/quality) — design D4. */
  readonly progressPct: number;
  readonly studyId: string | null;
  readonly error: string | null;
}

/** Steps with backing real work — feed the aggregate progress bar (design D4). Order matters. */
export const REAL_STEP_IDS: readonly StepId[] = ['fundamentals', 'peers', 'valuation', 'quality'];

/** Steps with NO backing layer in v1 — always rendered honestly, never active/done (FR-18). */
export const FUTURE_CAPABILITY_STEP_IDS: readonly StepId[] = ['sentiment', 'report'];
