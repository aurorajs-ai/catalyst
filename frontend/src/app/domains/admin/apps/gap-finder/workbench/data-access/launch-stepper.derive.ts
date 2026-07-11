/**
 * Pure derive of `PipelineStepper`'s visual state from a `study_run` snapshot (design D4 of
 * add-gap-finder-study-pipeline): maps the 3 REAL backend `currentStep` values onto the 6
 * design-fixed visual steps, keeping Sentimiento/Informe honestly `'future-capability'` — never
 * active/done — because no backing layer exists for them in v1 (FR-18, same discipline as the
 * rest of the BC).
 *
 * FAILED caveat (documented, not hidden): the backend nulls `currentStep` on FAILED (spec
 * "Failure leaves an honest terminal state" — `currentStep=null` alongside `status='FAILED'`), so
 * a SINGLE snapshot cannot tell WHICH real step was in flight when it failed. Rather than
 * fabricate a `'done'` state for steps that may or may not have completed, this derive marks
 * `fundamentals` (the first real step) as `'error'` and leaves the rest `'pending'` — the run's
 * `error` message (always surfaced via `StepperState.error`) carries the actual diagnostic detail;
 * the per-step highlight is a best-effort visual anchor, not a claim about exact progress.
 */
import { GapFinderStudyRunCurrentStepEnum, GapFinderStudyRunStatusEnum } from '@src/src/app/aurora.types';
import {
  FUTURE_CAPABILITY_STEP_IDS,
  REAL_STEP_IDS,
  type StepId,
  type StepperState,
  type StepperStep,
  type StepVisualState,
  type StudyRunSnapshot,
} from './launch.types';

/** Ordinal position of the run within the 3 REAL backend steps. -1 = nothing done yet. */
function resolveStepOrder(run: StudyRunSnapshot): number {
  if (run.status === GapFinderStudyRunStatusEnum.DONE) return 3;
  if (run.status === GapFinderStudyRunStatusEnum.FAILED) return -1;
  if (run.status === GapFinderStudyRunStatusEnum.QUEUED) return -1;

  switch (run.currentStep) {
    case GapFinderStudyRunCurrentStepEnum.INGESTION:
      return 0;
    case GapFinderStudyRunCurrentStepEnum.CALCULATION:
      return 1;
    case GapFinderStudyRunCurrentStepEnum.PERSISTENCE:
      return 2;
    default:
      return -1;
  }
}

/** `order` at which each REAL step becomes active/done (design D4 mapping table). */
const REAL_STEP_ACTIVE_ORDER: Partial<Record<StepId, number>> = {
  fundamentals: 0,
  peers: 0,
  valuation: 1,
  quality: 2,
};

function realStepState(stepId: StepId, order: number, failed: boolean): StepVisualState {
  const activeOrder = REAL_STEP_ACTIVE_ORDER[stepId]!;

  if (failed) {
    // Honest simplification — see file header FAILED caveat.
    return stepId === 'fundamentals' ? 'error' : 'pending';
  }

  if (order > activeOrder) return 'done';
  if (order === activeOrder) return 'active';
  return 'pending';
}

export function deriveStepperState(run: StudyRunSnapshot): StepperState {
  const order = resolveStepOrder(run);
  const failed = run.status === GapFinderStudyRunStatusEnum.FAILED;

  const steps: StepperStep[] = [
    { id: 'fundamentals', state: realStepState('fundamentals', order, failed) },
    { id: 'peers', state: realStepState('peers', order, failed) },
    { id: 'valuation', state: realStepState('valuation', order, failed) },
    { id: 'sentiment', state: 'future-capability' },
    { id: 'report', state: 'future-capability' },
    { id: 'quality', state: realStepState('quality', order, failed) },
  ];

  const doneRealSteps = steps.filter(
    (step) => REAL_STEP_IDS.includes(step.id) && step.state === 'done',
  ).length;

  const status: StepperState['status'] =
    run.status === GapFinderStudyRunStatusEnum.DONE
      ? 'done'
      : run.status === GapFinderStudyRunStatusEnum.FAILED
        ? 'failed'
        : run.status === GapFinderStudyRunStatusEnum.QUEUED
          ? 'queued'
          : 'running';

  return {
    steps,
    status,
    progressPct: Math.round((doneRealSteps / REAL_STEP_IDS.length) * 100),
    studyId: run.studyId,
    error: run.error,
  };
}

// Re-exported for consumers that only need the id lists (e.g. the stepper component's @for track).
export { FUTURE_CAPABILITY_STEP_IDS, REAL_STEP_IDS };
