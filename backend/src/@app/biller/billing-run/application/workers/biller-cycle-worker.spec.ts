/**
 * Direct-instantiation worker test — see biller-sync-worker.spec.ts header comment for why
 * (design D17 / SapSyncWorker precedent).
 */
import { BillerCycleWorker } from './biller-cycle-worker';

describe('BillerCycleWorker', () => {
  const findRunByIdService = { main: jest.fn() };
  const getCustomersService = { main: jest.fn() };
  const progressService = { startStage: jest.fn(), completeJob: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn(), failRun: jest.fn() };
  const failureRecorder = { handleFailure: jest.fn() };
  const customerQueue = { add: jest.fn() };

  function buildWorker(): BillerCycleWorker {
    return new BillerCycleWorker(
      findRunByIdService as never,
      getCustomersService as never,
      progressService as never,
      rollupService as never,
      failureRecorder as never,
      customerQueue as never,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    findRunByIdService.main.mockResolvedValue({ id: 'run-1', billingCycleId: 'cycle-c01' });
  });

  it('reads the population by keyset — bounded limit, ordered by rowId ascending, never unbounded', async () => {
    // Mutation this catches: dropping the `limit` (an unbounded read materialises the whole
    // population in one process — design D10) or dropping/misordering `order` (keyset pagination
    // breaks without a stable, monotonic ORDER BY).
    getCustomersService.main.mockResolvedValueOnce([
      { id: 'customer-1', rowId: 1 },
      { id: 'customer-2', rowId: 2 },
    ]);

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(getCustomersService.main).toHaveBeenCalledWith({
      where: { and: [{ status: { eq: 'ACTIVE' } }, { billingCycleId: { eq: 'cycle-c01' } }, { rowId: { gt: 0 } }] },
      order: [{ field: 'rowId', dir: 'asc' }],
      limit: 1000,
    });
  });

  it('selects the population by the cycle FOREIGN KEY, never by a free code — a sibling run of a different cycle sees none of it', async () => {
    // Mutation this catches: matching against a free `cycle` string (the pre-existing defect this
    // task fixes) instead of `billingCycleId` — two cycles could share a code-shaped value by
    // accident, or the column could simply not exist any more after the registry removal.
    const population: Record<string, Array<{ id: string; rowId: number }>> = {
      'cycle-c01': [{ id: 'customer-c01', rowId: 1 }],
      'cycle-c02': [{ id: 'customer-c02', rowId: 2 }],
    };
    getCustomersService.main.mockImplementation(
      async (queryStatement: { where: { and: Array<Record<string, { eq: unknown }>> } }) => {
        const cycleCondition = queryStatement.where.and.find((condition) => 'billingCycleId' in condition);
        const cycleId = cycleCondition?.billingCycleId.eq as string;
        const rowIdCondition = queryStatement.where.and.find((condition) => 'rowId' in condition) as
          | (Record<string, { eq: unknown }> & { rowId: { gt: number } })
          | undefined;
        const lastSeenRowId = rowIdCondition?.rowId.gt ?? 0;
        return (population[cycleId] ?? []).filter((customer) => customer.rowId > lastSeenRowId);
      },
    );
    findRunByIdService.main.mockResolvedValue({ id: 'run-2', billingCycleId: 'cycle-c02' });

    await buildWorker().dispatch({ runId: 'run-2' });

    expect(customerQueue.add).toHaveBeenCalledTimes(1);
    expect(customerQueue.add).toHaveBeenCalledWith('customer', { runId: 'run-2', customerId: 'customer-c02' });
  });

  it('loops the keyset until a short page, accumulating every customer across pages', async () => {
    // Mutation this catches: stopping after the first page regardless of its size — a population
    // larger than 1000 would silently lose every customer past the first page.
    const firstPage = Array.from({ length: 1000 }, (_, i) => ({ id: `customer-${i}`, rowId: i + 1 }));
    const secondPage = [{ id: 'customer-1000', rowId: 1001 }];
    getCustomersService.main.mockResolvedValueOnce(firstPage).mockResolvedValueOnce(secondPage);

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(getCustomersService.main).toHaveBeenCalledTimes(2);
    expect(getCustomersService.main).toHaveBeenNthCalledWith(2, {
      where: { and: [{ status: { eq: 'ACTIVE' } }, { billingCycleId: { eq: 'cycle-c01' } }, { rowId: { gt: 1000 } }] },
      order: [{ field: 'rowId', dir: 'asc' }],
      limit: 1000,
    });
    expect(customerQueue.add).toHaveBeenCalledTimes(1001);
  });

  it('sets the CUSTOMER stage jobsTotal BEFORE fanning out, and enqueues exactly one job per selected customer', async () => {
    // Mutation this catches: fanning out before the denominator is set — a customer job could
    // complete and try to close a stage whose jobsTotal is still 0, and (0 completed)/(0 total)
    // would read as "done" for a run that has not started.
    getCustomersService.main.mockResolvedValueOnce([
      { id: 'customer-1', rowId: 1 },
      { id: 'customer-2', rowId: 2 },
    ]);

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(progressService.startStage).toHaveBeenCalledWith('run-1', 'CUSTOMER', 2);
    // F5: the INVOICE stage's denominator is known BEFORE the fan-out too — the customer
    // population size, same as CUSTOMER's — so its accounting is driven by ONE reserved slot per
    // customer (resolved by an invoice job, a nothing-to-bill customer, or a dead-letter) rather
    // than by a transient per-invoice counter that can hit zero while other customers are still
    // in flight.
    expect(progressService.startStage).toHaveBeenCalledWith('run-1', 'INVOICE', 2);
    const customerStageCallOrder = progressService.startStage.mock.invocationCallOrder[
      progressService.startStage.mock.calls.findIndex((call) => call[1] === 'CUSTOMER')
    ];
    const firstEnqueueOrder = customerQueue.add.mock.invocationCallOrder[0];
    expect(customerStageCallOrder).toBeLessThan(firstEnqueueOrder);

    expect(customerQueue.add).toHaveBeenNthCalledWith(1, 'customer', {
      runId: 'run-1',
      customerId: 'customer-1',
    });
    expect(customerQueue.add).toHaveBeenNthCalledWith(2, 'customer', {
      runId: 'run-1',
      customerId: 'customer-2',
    });
  });

  it('completes its own CYCLE stage job after fanning out', async () => {
    getCustomersService.main.mockResolvedValueOnce([{ id: 'customer-1', rowId: 1 }]);

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(progressService.startStage).toHaveBeenCalledWith('run-1', 'CYCLE', 1);
    expect(progressService.completeJob).toHaveBeenCalledWith('run-1', 'CYCLE');
  });

  it('asks the rollup service to check completion after closing its own CYCLE job, even when zero customers were selected', async () => {
    // The bug this closes: with zero customers, no customer/invoice/pdf/remittance job is ever
    // enqueued, so none of those workers' own finalizeIfFullyClosed() call ever fires. The CYCLE
    // worker is the last thing that runs in that scenario, so it must ask itself — otherwise a
    // run that has, in fact, closed every stage (CUSTOMER/INVOICE/PDF/REMITTANCE created at zero
    // jobs, SYNC and CYCLE completed) is left stuck IN_PROGRESS forever.
    getCustomersService.main.mockResolvedValueOnce([]);

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(progressService.startStage).toHaveBeenCalledWith('run-1', 'CUSTOMER', 0);
    expect(rollupService.finalizeIfFullyClosed).toHaveBeenCalledWith('run-1');
    const completeJobOrder = progressService.completeJob.mock.invocationCallOrder[0];
    const finalizeOrder = rollupService.finalizeIfFullyClosed.mock.invocationCallOrder[0];
    expect(completeJobOrder).toBeLessThan(finalizeOrder);
  });

  describe('onWorkerFailed()', () => {
    it('fails the run and releases the period when the CYCLE job dead-letters (F2)', async () => {
      // Mutation this catches: recording the error and failing the stage job (both already
      // happened before this fix) without ever calling rollupService.failRun — a dead-lettered
      // CYCLE job never creates the downstream CUSTOMER/INVOICE/PDF/REMITTANCE stage rows, so
      // `finalizeIfFullyClosed`'s "every stage exists and is closed" check can never become true:
      // the run stays IN_PROGRESS forever, the period stays locked, and the run can neither be
      // cancelled (wrong state) nor relaunched (period already taken) — an operator dead end.
      const job = {
        data: { runId: 'run-1' },
        id: 'job-1',
        attemptsMade: 3,
        opts: { attempts: 3 },
      };
      const error = new Error('boom');

      await buildWorker().onWorkerFailed(job as never, error);

      expect(failureRecorder.handleFailure).toHaveBeenCalledWith(
        expect.objectContaining({ runId: 'run-1', stage: 'CYCLE', error }),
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
