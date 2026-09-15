/**
 * Tests BillerSyncWorker's dispatch logic directly (NOT via NestJS TestingModule with the real
 * @Processor decorator), following SapSyncWorker's documented precedent: BullMQ's import chain
 * does not survive ts-jest under TestingModule DI resolution (design D17).
 */
import { BillerBillingRunStateEnum } from '@api/graphql';

import { BillerSyncWorker } from './biller-sync-worker';

describe('BillerSyncWorker', () => {
  const findRunByIdService = { main: jest.fn() };
  const updateRunService = { main: jest.fn() };
  const progressService = { startStage: jest.fn(), completeJob: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn(), failRun: jest.fn() };
  const failureRecorder = { handleFailure: jest.fn() };
  const cycleQueue = { add: jest.fn() };

  function buildWorker(): BillerSyncWorker {
    return new BillerSyncWorker(
      findRunByIdService as never,
      updateRunService as never,
      progressService as never,
      rollupService as never,
      failureRecorder as never,
      cycleQueue as never,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('proceeds to IN_PROGRESS and enqueues the cycle job for a run that reached SYNC', async () => {
    // Mutation this catches: enqueuing the cycle job unconditionally is no longer a risk this test
    // needs to catch for "already billed" (the launch handler refuses that pair before this run
    // ever exists), but the CREATED guard below still protects against a redelivered job.
    findRunByIdService.main.mockResolvedValue({ id: 'run-1', period: '202607', state: BillerBillingRunStateEnum.CREATED });

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(progressService.startStage).toHaveBeenCalledWith('run-1', 'SYNC', 1);
    expect(progressService.completeJob).toHaveBeenCalledWith('run-1', 'SYNC');
    expect(updateRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'run-1', state: BillerBillingRunStateEnum.IN_PROGRESS }),
    );
    expect(cycleQueue.add).toHaveBeenCalledTimes(1);
    expect(cycleQueue.add).toHaveBeenCalledWith('cycle', { runId: 'run-1' });
    expect(rollupService.finalizeIfFullyClosed).toHaveBeenCalledWith('run-1');
  });

  it('writes the CREATED → VALIDATING → IN_PROGRESS sequence (F3)', async () => {
    // Mutation this catches: never writing VALIDATING at all (the spec's state machine and the
    // panel's stepper both name it as a distinct phase) or writing it AFTER IN_PROGRESS (wrong
    // order).
    findRunByIdService.main.mockResolvedValue({ id: 'run-1', period: '202607', state: BillerBillingRunStateEnum.CREATED });

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(updateRunService.main).toHaveBeenNthCalledWith(1, {
      id: 'run-1',
      state: BillerBillingRunStateEnum.VALIDATING,
    });
    expect(updateRunService.main).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ id: 'run-1', state: BillerBillingRunStateEnum.IN_PROGRESS }),
    );
  });

  it('skips a run that is no longer CREATED, instead of walking its state backwards', async () => {
    // Mutation this catches: writing VALIDATING without reading the run's state first. This job
    // can be redelivered — a throw anywhere in its tail makes BullMQ retry it — and a retry that
    // re-ran the whole dispatch would write VALIDATING over IN_PROGRESS, move the panel's stepper
    // backwards, create a second SYNC stage row and enqueue a second cycle job, fanning the whole
    // run out twice.
    findRunByIdService.main.mockResolvedValue({
      id: 'run-1',
      period: '202607',
      state: BillerBillingRunStateEnum.IN_PROGRESS,
    });

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(updateRunService.main).not.toHaveBeenCalled();
    expect(progressService.startStage).not.toHaveBeenCalled();
    expect(cycleQueue.add).not.toHaveBeenCalled();
  });

  describe('onWorkerFailed()', () => {
    it('fails the run and releases the period when the SYNC job dead-letters (a throw, not a business refusal)', async () => {
      // Mutation this catches: recording the error and failing the stage job (both already
      // happened before this fix) without ever moving the run to FAILED — the run would stall
      // IN_PROGRESS forever with no stage left to drive it, and the period would stay locked with
      // no way to relaunch it (the exact defect F3 closes: "A throw in the sync stage hangs the
      // run forever").
      const job = {
        data: { runId: 'run-1' },
        id: 'job-1',
        attemptsMade: 3,
        opts: { attempts: 3 },
      };
      const error = new Error('boom');

      await buildWorker().onWorkerFailed(job as never, error);

      expect(failureRecorder.handleFailure).toHaveBeenCalledWith(
        expect.objectContaining({ runId: 'run-1', stage: 'SYNC', error }),
      );
      expect(rollupService.failRun).toHaveBeenCalledWith('run-1', error.message);
    });

    it('does NOT fail the run yet while attempts remain (an intermediate attempt, not a dead-letter)', async () => {
      const job = {
        data: { runId: 'run-1' },
        id: 'job-1',
        attemptsMade: 1,
        opts: { attempts: 3 },
      };

      await buildWorker().onWorkerFailed(job as never, new Error('boom'));

      expect(rollupService.failRun).not.toHaveBeenCalled();
    });
  });
});
