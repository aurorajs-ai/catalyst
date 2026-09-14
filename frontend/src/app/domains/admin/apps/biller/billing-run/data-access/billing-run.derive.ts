import {
  BillerBillingRunStageStageEnum,
  BillerBillingRunStateEnum,
  type BillerBillingRunStage,
  type BillerCustomer,
} from '@src/src/app/aurora.types';

/**
 * The six queue stages a run walks, in the order the engine walks them. Fixed here rather than
 * derived from the rows returned: the panel must show all six from the moment the run exists, and
 * a stage the engine has not reached yet has no row at all.
 */
export const BILLING_RUN_STAGE_ORDER: readonly BillerBillingRunStageStageEnum[] = [
  BillerBillingRunStageStageEnum.SYNC,
  BillerBillingRunStageStageEnum.CYCLE,
  BillerBillingRunStageStageEnum.CUSTOMER,
  BillerBillingRunStageStageEnum.INVOICE,
  BillerBillingRunStageStageEnum.PDF,
  BillerBillingRunStageStageEnum.REMITTANCE,
];

/** How far a stage has got. `current` is held by at most one stage of a run. */
export type StageStatus = 'finished' | 'current' | 'pending';

/** One row of the stepper: a stage of the run with its four persisted counters. */
export interface StageStep {
  stage: BillerBillingRunStageStageEnum;
  status: StageStatus;
  /** False when the engine has not created this stage's row yet — the counters are then all zero. */
  hasRow: boolean;
  jobsTotal: number;
  jobsCompleted: number;
  jobsFailed: number;
  jobsPending: number;
  /**
   * How far the stage has got, as a PERCENTAGE. Spartan's progress indicator offsets itself by
   * `100 - value` and ignores `max`, so a fraction would paint a stub for a finished stage.
   */
  progressPercent: number;
  startedAt: string | null;
  finishedAt: string | null;
}

type StageRow = BillerBillingRunStage | null | undefined;

function count(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/**
 * Projects the run's persisted stage rows onto the six stages the operator is shown.
 *
 * Every number here is read from the row as the engine wrote it; the panel performs no arithmetic
 * of its own that could contradict the counters. This is the client half of the `biller-billing-run`
 * requirement "Stage counters are the panel's data source", which makes the persisted counters the
 * authoritative progress record and defines the current step as "the first stage with a start
 * timestamp and no end timestamp" — implemented literally below. A job counts as failed only once
 * it has exhausted its retries, so a job the queue is still retrying arrives inside `jobsPending`
 * and is never presented as a failure.
 *
 * @rule BR-BILLER-013
 */
export function resolveStageSteps(rows: readonly StageRow[] | null | undefined): StageStep[] {
  const byStage = new Map<BillerBillingRunStageStageEnum, BillerBillingRunStage>();
  for (const row of rows ?? []) {
    if (row && !byStage.has(row.stage)) byStage.set(row.stage, row);
  }

  // "the first stage with a start timestamp and no end timestamp", walked in ENGINE order so a
  // second row left open by a crash cannot steal the marker from the stage that really is running.
  const currentStage = BILLING_RUN_STAGE_ORDER.find((stage) => {
    const row = byStage.get(stage);
    return !!row?.startedAt && !row.finishedAt;
  });

  return BILLING_RUN_STAGE_ORDER.map((stage) => {
    const row = byStage.get(stage);
    const status: StageStatus = row?.finishedAt
      ? 'finished'
      : stage === currentStage
        ? 'current'
        : 'pending';

    const jobsTotal = count(row?.jobsTotal);
    const jobsCompleted = count(row?.jobsCompleted);

    return {
      stage,
      status,
      hasRow: !!row,
      jobsTotal,
      jobsCompleted,
      jobsFailed: count(row?.jobsFailed),
      jobsPending: count(row?.jobsPending),
      progressPercent: percentOf(jobsCompleted, jobsTotal),
      startedAt: row?.startedAt ?? null,
      finishedAt: row?.finishedAt ?? null,
    };
  });
}

/** A whole percentage, clamped to the track, with no job total treated as no progress. */
function percentOf(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((done / total) * 100));
}

/**
 * The billing cycles actually present in the customer master, de-duplicated and sorted.
 *
 * TEMPORARY mechanical adjustment (add-biller-billing-cycle-master, group 2): `billingCycle` used
 * to be a free CRM code stored directly on the customer; it is now a reference to the cycle
 * master, so the code is read through `.code`. This function is scheduled for full replacement by
 * a read of the cycle master itself (design.md D8, task 7.2) — do not extend this logic further.
 */
export function resolveDistinctCycles(
  customers: readonly (BillerCustomer | null | undefined)[] | null | undefined,
): string[] {
  const cycles = new Set<string>();
  for (const customer of customers ?? []) {
    const cycle = customer?.billingCycle?.code?.trim();
    if (cycle) cycles.add(cycle);
  }

  return [...cycles].sort();
}

/**
 * The run a period's deletion has to resolve, or `null` when there is nothing to delete.
 *
 * The period registry holds at most one entry per period and that entry names the run it belongs
 * to, so a period resolves to zero or one run with no heuristic. There is deliberately no "most
 * recent run of that period" fallback: the history keeps every cancelled attempt, and picking one
 * of those would cancel a run the operator never asked about.
 */
export function resolveRunToCancel(
  registry: { currentBillingRunId?: string | null } | null | undefined,
): string | null {
  return registry?.currentBillingRunId ? registry.currentBillingRunId : null;
}

// The month is RANGE-checked, not merely shaped: where `<input type="month">` degrades to a
// plain text field the operator can type 2026-13, and a period of 202613 would reach the engine.
const MONTH_VALUE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/**
 * `YYYY-MM` (what an `<input type="month">` holds) → `AAAAMM` (what the engine takes).
 * Returns an empty string for anything else, so a half-typed value can never become a half-period.
 */
export function toPeriod(monthValue: string | null | undefined): string {
  const match = MONTH_VALUE.exec(monthValue ?? '');
  return match ? `${match[1]}${match[2]}` : '';
}

/**
 * Whether the run can still advance on its own, and therefore whether the LIST is worth re-reading.
 * `COMPLETED_WITH_ERRORS` is deliberately absent: the engine only moves it once an operator retries
 * a customer, and the list is not where that happens.
 *
 * The run screen asks a finer question and answers it from the stage counters rather than from the
 * state (see `use-billing-run-polling.ts`), because a retried run keeps this state while its job is
 * in flight. The consequence, accepted here: a run retried from its own screen keeps a still badge
 * on the list until something else re-reads it.
 */
export function isPollingActive(state: BillerBillingRunStateEnum | null | undefined): boolean {
  return (
    state === BillerBillingRunStateEnum.CREATED ||
    state === BillerBillingRunStateEnum.VALIDATING ||
    state === BillerBillingRunStateEnum.IN_PROGRESS
  );
}
