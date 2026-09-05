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
  const getBillingPeriodsService = { main: jest.fn() };
  const progressService = { startStage: jest.fn(), completeJob: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn() };
  const failureRecorder = { handleFailure: jest.fn() };
  const cycleQueue = { add: jest.fn() };

  function buildWorker(): BillerSyncWorker {
    return new BillerSyncWorker(
      findRunByIdService as never,
      updateRunService as never,
      getBillingPeriodsService as never,
      progressService as never,
      rollupService as never,
      failureRecorder as never,
      cycleQueue as never,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('proceeds to IN_PROGRESS and enqueues the cycle job when the period is free', async () => {
    // Mutation this catches: enqueuing the cycle job unconditionally, or moving to IN_PROGRESS
    // without checking billedAt, would let an already-billed period slip through re-processing.
    findRunByIdService.main.mockResolvedValue({ id: 'run-1', period: '202607' });
    getBillingPeriodsService.main.mockResolvedValue([{ period: '202607', billedAt: null }]);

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

  it('fails the run with a recorded reason and enqueues nothing when the period is already billed', async () => {
    // Mutation this catches: failing to record failureReason, or enqueuing the cycle job anyway
    // — either would let an already-billed month be re-processed silently.
    findRunByIdService.main.mockResolvedValue({ id: 'run-1', period: '202607' });
    getBillingPeriodsService.main.mockResolvedValue([
      { period: '202607', billedAt: '2026-01-01T00:00:00.000Z' },
    ]);

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(updateRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'run-1',
        state: BillerBillingRunStateEnum.FAILED,
        failureReason: expect.any(String),
      }),
    );
    expect(cycleQueue.add).not.toHaveBeenCalled();
    expect(rollupService.finalizeIfFullyClosed).not.toHaveBeenCalled();
  });
});
