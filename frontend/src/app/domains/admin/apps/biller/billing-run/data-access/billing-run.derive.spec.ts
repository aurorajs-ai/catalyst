import '@angular/compiler';
import {
  BillerBillingRunStageStageEnum as Stage,
  BillerBillingRunStateEnum as State,
  type BillerBillingRunStage,
} from '@src/src/app/aurora.types';
import {
  BILLING_RUN_STAGE_ORDER,
  isPollingActive,
  resolveRunToCancel,
  resolveStageSteps,
  toPeriod,
} from './billing-run.derive';

/**
 * Pure-function seam for the billing control panel. Every decision the panel makes about what to
 * show lives here so it can be driven without a DOM, Apollo or TestBed — the runner is Vitest with
 * `isolate: false`, where module mocking is flaky.
 */

function makeStage(overrides: Partial<BillerBillingRunStage> = {}): BillerBillingRunStage {
  return {
    __typename: 'BillerBillingRunStage',
    id: 'stage-1',
    rowId: 1,
    billingRunId: 'run-1',
    stage: Stage.SYNC,
    jobsTotal: 0,
    jobsCompleted: 0,
    jobsFailed: 0,
    jobsPending: 0,
    startedAt: null,
    finishedAt: null,
    ...overrides,
  } as BillerBillingRunStage;
}

describe('resolveStageSteps', () => {
  it('renders the six engine stages in fixed order however the rows arrive', () => {
    const steps = resolveStageSteps([
      makeStage({ id: 's-remittance', stage: Stage.REMITTANCE }),
      makeStage({ id: 's-customer', stage: Stage.CUSTOMER }),
      makeStage({ id: 's-sync', stage: Stage.SYNC }),
    ]);

    expect(steps.map((step) => step.stage)).toEqual([
      Stage.SYNC,
      Stage.CYCLE,
      Stage.CUSTOMER,
      Stage.INVOICE,
      Stage.PDF,
      Stage.REMITTANCE,
    ]);
    expect(BILLING_RUN_STAGE_ORDER).toEqual([
      Stage.SYNC,
      Stage.CYCLE,
      Stage.CUSTOMER,
      Stage.INVOICE,
      Stage.PDF,
      Stage.REMITTANCE,
    ]);
  });

  it('renders a stage with no row as pending with zero counters, never as missing', () => {
    const steps = resolveStageSteps([
      makeStage({ stage: Stage.SYNC, startedAt: '2026-07-01T10:00:00Z', finishedAt: '2026-07-01T10:00:05Z', jobsTotal: 1, jobsCompleted: 1 }),
      makeStage({ stage: Stage.CYCLE, startedAt: '2026-07-01T10:00:05Z', finishedAt: '2026-07-01T10:00:07Z', jobsTotal: 1, jobsCompleted: 1 }),
      makeStage({ stage: Stage.CUSTOMER, startedAt: '2026-07-01T10:00:07Z', jobsTotal: 7, jobsCompleted: 5, jobsFailed: 1, jobsPending: 1 }),
    ]);

    expect(steps).toHaveLength(6);
    const missing = steps.filter((step) =>
      [Stage.INVOICE, Stage.PDF, Stage.REMITTANCE].includes(step.stage),
    );
    expect(missing.map((step) => step.status)).toEqual(['pending', 'pending', 'pending']);
    for (const step of missing) {
      expect(step.jobsTotal).toBe(0);
      expect(step.jobsCompleted).toBe(0);
      expect(step.jobsFailed).toBe(0);
      expect(step.jobsPending).toBe(0);
      expect(step.hasRow).toBe(false);
    }
  });

  it('reports the counters of a stage in flight exactly as persisted', () => {
    const steps = resolveStageSteps([
      makeStage({ stage: Stage.CUSTOMER, startedAt: '2026-07-01T10:00:07Z', jobsTotal: 7, jobsCompleted: 5, jobsFailed: 1, jobsPending: 1 }),
    ]);

    const customer = steps.find((step) => step.stage === Stage.CUSTOMER)!;
    expect(customer.jobsTotal).toBe(7);
    expect(customer.jobsCompleted).toBe(5);
    expect(customer.jobsFailed).toBe(1);
    expect(customer.jobsPending).toBe(1);
    expect(customer.status).toBe('current');
  });

  it('classifies the FIRST stage with a start and no end as the current one', () => {
    const steps = resolveStageSteps([
      makeStage({ stage: Stage.SYNC, startedAt: '2026-07-01T10:00:00Z', finishedAt: '2026-07-01T10:00:05Z' }),
      makeStage({ stage: Stage.CYCLE, startedAt: '2026-07-01T10:00:05Z', finishedAt: '2026-07-01T10:00:07Z' }),
      makeStage({ stage: Stage.CUSTOMER, startedAt: '2026-07-01T10:00:07Z', finishedAt: null }),
    ]);

    expect(steps.map((step) => step.status)).toEqual([
      'finished',
      'finished',
      'current',
      'pending',
      'pending',
      'pending',
    ]);
  });

  it('yields exactly one current stage when two rows are open at once', () => {
    const steps = resolveStageSteps([
      makeStage({ stage: Stage.CUSTOMER, startedAt: '2026-07-01T10:00:07Z', finishedAt: null }),
      makeStage({ stage: Stage.INVOICE, startedAt: '2026-07-01T10:00:09Z', finishedAt: null }),
    ]);

    expect(steps.filter((step) => step.status === 'current')).toHaveLength(1);
    expect(steps.find((step) => step.status === 'current')!.stage).toBe(Stage.CUSTOMER);
    // the later open row keeps its own counters and its row, it just is not THE current stage
    const invoice = steps.find((step) => step.stage === Stage.INVOICE)!;
    expect(invoice.status).toBe('pending');
    expect(invoice.hasRow).toBe(true);
  });

  it('yields no current stage when no row is open', () => {
    const steps = resolveStageSteps([
      makeStage({ stage: Stage.SYNC, startedAt: '2026-07-01T10:00:00Z', finishedAt: '2026-07-01T10:00:05Z' }),
    ]);

    expect(steps.some((step) => step.status === 'current')).toBe(false);
  });

  it('renders every stage pending with zero counters for a run that has no row yet', () => {
    const steps = resolveStageSteps([]);

    expect(steps).toHaveLength(6);
    expect(steps.every((step) => step.status === 'pending')).toBe(true);
    expect(steps.every((step) => step.jobsTotal === 0)).toBe(true);
  });

  it('treats a finished stage with zero jobs as finished, not pending', () => {
    const steps = resolveStageSteps(
      BILLING_RUN_STAGE_ORDER.map((stage) =>
        makeStage({
          stage,
          startedAt: '2026-07-01T10:00:00Z',
          finishedAt: '2026-07-01T10:00:01Z',
          jobsTotal: 0,
        }),
      ),
    );

    expect(steps.map((step) => step.status)).toEqual(Array(6).fill('finished'));
    expect(steps.every((step) => step.jobsTotal === 0)).toBe(true);
  });

  it('tolerates a null row list and null counters without inventing arithmetic', () => {
    expect(resolveStageSteps(null)).toHaveLength(6);
    expect(resolveStageSteps(undefined)).toHaveLength(6);

    const steps = resolveStageSteps([
      makeStage({ stage: Stage.SYNC, jobsTotal: null as unknown as number }),
      null,
    ]);
    expect(steps.find((step) => step.stage === Stage.SYNC)!.jobsTotal).toBe(0);
  });

  // The progress bar takes a PERCENTAGE, not a fraction: Spartan's indicator offsets by
  // `100 - value` and ignores `max`, so a stage that reports 1 of 1 must arrive as 100.
  it('states the progress of a stage as a percentage of its own job total', () => {
    const [sync, cycle, customer] = resolveStageSteps([
      makeStage({ stage: Stage.SYNC, jobsTotal: 1, jobsCompleted: 1 }),
      makeStage({ stage: Stage.CYCLE, jobsTotal: 4, jobsCompleted: 1 }),
      makeStage({ stage: Stage.CUSTOMER, jobsTotal: 3, jobsCompleted: 2 }),
    ]);

    expect(sync.progressPercent).toBe(100);
    expect(cycle.progressPercent).toBe(25);
    expect(customer.progressPercent).toBe(67);
  });

  it('states zero progress for a stage with no job rather than dividing by zero', () => {
    const steps = resolveStageSteps([makeStage({ stage: Stage.SYNC, jobsTotal: 0 })]);

    expect(steps.every((step) => step.progressPercent === 0)).toBe(true);
  });

  it('never states more than full progress when the counters overshoot the total', () => {
    const [sync] = resolveStageSteps([
      makeStage({ stage: Stage.SYNC, jobsTotal: 2, jobsCompleted: 3 }),
    ]);

    expect(sync.progressPercent).toBe(100);
  });
});

describe('resolveRunToCancel', () => {
  const run = (id: string | null) => (id ? ({ __typename: 'BillerBillingRun', id } as never) : null);

  it('resolves the pair to the ONE run that holds its reservation', () => {
    expect(resolveRunToCancel(run('run-7'))).toBe('run-7');
  });

  // The deletion this gates is PHYSICAL and irreversible, so no run holding the pair must never
  // fall back to the most recent run of that period — the history keeps every cancelled attempt.
  it('resolves nothing to delete when no run holds the pair', () => {
    expect(resolveRunToCancel(null)).toBeNull();
    expect(resolveRunToCancel(undefined)).toBeNull();
  });
});

describe('toPeriod', () => {
  it('converts a month input value to the AAAAMM the engine takes', () => {
    expect(toPeriod('2026-07')).toBe('202607');
    expect(toPeriod('2026-12')).toBe('202612');
  });

  it('returns an empty string for an absent or malformed value rather than a half-period', () => {
    expect(toPeriod(null)).toBe('');
    expect(toPeriod(undefined)).toBe('');
    expect(toPeriod('')).toBe('');
    expect(toPeriod('2026')).toBe('');
    expect(toPeriod('2026-7')).toBe('');
  });

  // Where `<input type="month">` degrades to a plain text field the operator can type an impossible
  // month, and nothing downstream would catch a period of 202613.
  it('refuses a month that does not exist', () => {
    expect(toPeriod('2026-00')).toBe('');
    expect(toPeriod('2026-13')).toBe('');
    expect(toPeriod('2026-99')).toBe('');
  });
});

describe('isPollingActive', () => {
  it('is true only for the three states a run advances from on its own', () => {
    expect(isPollingActive(State.CREATED)).toBe(true);
    expect(isPollingActive(State.VALIDATING)).toBe(true);
    expect(isPollingActive(State.IN_PROGRESS)).toBe(true);
  });

  it('is false for every state that cannot advance without an operator', () => {
    expect(isPollingActive(State.COMPLETED)).toBe(false);
    expect(isPollingActive(State.FAILED)).toBe(false);
    expect(isPollingActive(State.CANCELLED)).toBe(false);
    expect(isPollingActive(State.COMPLETED_WITH_ERRORS)).toBe(false);
  });

  it('is false when the state is not known yet', () => {
    expect(isPollingActive(null)).toBe(false);
    expect(isPollingActive(undefined)).toBe(false);
  });
});
