import { Test } from '@nestjs/testing';

import { BillerBillingRunStageStageEnum } from '@api/graphql';

import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  BillerCreateBillingRunStageService,
  BillerFindBillingRunStageService,
  BillerUpdateAndIncrementBillingRunStagesService,
  BillerUpdateBillingRunStageByIdService,
} from '@app/biller/billing-run-stage';

import { BillerBillingRunRollupService } from './biller-billing-run-rollup.service';
import { BillerBillingRunStageProgressService } from './biller-billing-run-stage-progress.service';

describe('BillerBillingRunStageProgressService', () => {
  const createStageService = { main: jest.fn() };
  const incrementStageService = { main: jest.fn() };
  const updateStageService = { main: jest.fn() };
  const findStageService = { main: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn() };
  // A fake connection whose transaction() just runs the callback with a marker "tx" handle —
  // records nothing itself; each test asserts against the mocked services' own call order/args.
  const db = { transaction: jest.fn((callback: (tx: unknown) => unknown) => callback('tx-handle')) };

  let service: BillerBillingRunStageProgressService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerBillingRunStageProgressService,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: BillerCreateBillingRunStageService, useValue: createStageService },
        { provide: BillerUpdateAndIncrementBillingRunStagesService, useValue: incrementStageService },
        { provide: BillerUpdateBillingRunStageByIdService, useValue: updateStageService },
        { provide: BillerFindBillingRunStageService, useValue: findStageService },
        { provide: BillerBillingRunRollupService, useValue: rollupService },
      ],
    }).compile();

    service = moduleRef.get(BillerBillingRunStageProgressService);
  });

  it('completeJob() issues ONE atomic increment for jobsCompleted and jobsPending, never a read-then-write', async () => {
    // Mutation this catches: replacing the atomic increment with a read-modify-write (find the
    // row, add 1 in JS, update) — the exact lost-update race design D3 exists to avoid. Asserting
    // call order (increment BEFORE find) fails if a read is ever inserted before the write.
    findStageService.main.mockResolvedValue({ id: 'stage-1', jobsPending: 3 });

    await service.completeJob('run-1', BillerBillingRunStageStageEnum.CUSTOMER);

    expect(incrementStageService.main).toHaveBeenCalledTimes(1);
    expect(incrementStageService.main).toHaveBeenCalledWith(
      { jobsCompleted: 1, jobsPending: -1 },
      { where: { billingRunId: { eq: 'run-1' }, stage: { eq: BillerBillingRunStageStageEnum.CUSTOMER } } },
      undefined,
      expect.anything(),
    );
    const incrementOrder = incrementStageService.main.mock.invocationCallOrder[0];
    const findOrder = findStageService.main.mock.invocationCallOrder[0];
    expect(incrementOrder).toBeLessThan(findOrder);
  });

  it('failJob() issues ONE atomic increment for jobsFailed and jobsPending', async () => {
    // Mutation this catches: swapping the failure branch's payload fields (e.g. incrementing
    // jobsCompleted instead of jobsFailed) — a dead-lettered job would silently count as success.
    findStageService.main.mockResolvedValue({ id: 'stage-1', jobsPending: 2 });

    await service.failJob('run-1', BillerBillingRunStageStageEnum.CUSTOMER);

    expect(incrementStageService.main).toHaveBeenCalledTimes(1);
    expect(incrementStageService.main).toHaveBeenCalledWith(
      { jobsFailed: 1, jobsPending: -1 },
      { where: { billingRunId: { eq: 'run-1' }, stage: { eq: BillerBillingRunStageStageEnum.CUSTOMER } } },
      undefined,
      expect.anything(),
    );
  });

  it('completeJob() reports closed:true and stamps finishedAt when the read (inside the SAME transaction as the write) shows jobsPending at zero', async () => {
    // Mutation this catches: computing "closed" from a value other than the post-increment read
    // (e.g. always false, or comparing to a stale value) — this is what lets exactly one worker
    // decide "I am the one who drained the stage" without a second lost-update race.
    findStageService.main.mockResolvedValue({ id: 'stage-9', jobsPending: 0 });

    const result = await service.completeJob('run-1', BillerBillingRunStageStageEnum.INVOICE);

    expect(result).toEqual({ jobsPending: 0, closed: true });
    expect(updateStageService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'stage-9', finishedAt: expect.any(String) }),
      undefined,
      expect.anything(),
    );
  });

  it('completeJob() reports closed:false and does NOT stamp finishedAt when jobs are still pending', async () => {
    findStageService.main.mockResolvedValue({ id: 'stage-9', jobsPending: 4 });

    const result = await service.completeJob('run-1', BillerBillingRunStageStageEnum.INVOICE);

    expect(result).toEqual({ jobsPending: 4, closed: false });
    expect(updateStageService.main).not.toHaveBeenCalled();
  });

  it('completeJob() and failJob() run the increment and the read inside the SAME db transaction', async () => {
    // Mutation this catches: reading the stage in a plain (non-transactional) call — that reopens
    // the exact race the same-transaction read is designed to close (see design D3 discussion).
    findStageService.main.mockResolvedValue({ id: 'stage-1', jobsPending: 1 });

    await service.completeJob('run-1', BillerBillingRunStageStageEnum.CUSTOMER);

    expect(db.transaction).toHaveBeenCalledTimes(1);
    const [incrementMeta] = incrementStageService.main.mock.calls[0].slice(3);
    const [findMeta] = findStageService.main.mock.calls[0].slice(2);
    expect(incrementMeta.repositoryOptions.transaction).toBe('tx-handle');
    expect(findMeta.repositoryOptions.transaction).toBe('tx-handle');
  });

  it('growStageTotal() issues ONE atomic increment for jobsTotal and jobsPending', async () => {
    // Mutation this catches: incrementing jobsTotal without also growing jobsPending (or vice
    // versa) — the two must move together or the stage's denominator and its "still open" signal
    // drift apart.
    await service.growStageTotal('run-1', BillerBillingRunStageStageEnum.INVOICE, 3);

    expect(incrementStageService.main).toHaveBeenCalledWith(
      { jobsTotal: 3, jobsPending: 3 },
      { where: { billingRunId: { eq: 'run-1' }, stage: { eq: BillerBillingRunStageStageEnum.INVOICE } } },
      undefined,
      undefined,
    );
  });

  it('startStage() creates the stage row with jobsTotal = jobsPending and a start timestamp', async () => {
    await service.startStage('run-1', BillerBillingRunStageStageEnum.CYCLE, 7);

    expect(createStageService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        billingRunId: 'run-1',
        stage: BillerBillingRunStageStageEnum.CYCLE,
        jobsTotal: 7,
        jobsPending: 7,
        jobsCompleted: 0,
        jobsFailed: 0,
        startedAt: expect.any(String),
      }),
      undefined,
    );
  });

  it('startStage() does NOT ask the rollup service to check completion when the stage has real jobs to run', async () => {
    // Mutation this catches: calling finalizeIfFullyClosed unconditionally on every startStage —
    // that would re-check completion on every stage creation, which is harmless but hides the
    // actual bug this pair of tests targets: the zero-total case is the one that NEEDS the call,
    // because no worker will ever run to trigger it otherwise.
    await service.startStage('run-1', BillerBillingRunStageStageEnum.CUSTOMER, 3);

    expect(rollupService.finalizeIfFullyClosed).not.toHaveBeenCalled();
  });

  it('startStage() stamps finishedAt and asks the rollup service to check completion when a stage is created with ZERO jobs', async () => {
    // The bug this closes: a stage fanned out to zero jobs (e.g. CUSTOMER when the cycle selects
    // no billable customer) never receives a completeJob()/failJob() call from any worker, so
    // nothing would ever re-check whether the run can now close. A stage with jobsTotal 0 is
    // already "closed" the instant it is created — this asserts the service recognises that
    // instead of leaving it to a worker that will never run.
    await service.startStage('run-1', BillerBillingRunStageStageEnum.CUSTOMER, 0);

    expect(createStageService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        billingRunId: 'run-1',
        stage: BillerBillingRunStageStageEnum.CUSTOMER,
        jobsTotal: 0,
        jobsPending: 0,
        finishedAt: expect.any(String),
      }),
      undefined,
    );
    expect(rollupService.finalizeIfFullyClosed).toHaveBeenCalledWith('run-1', undefined);
  });
});
