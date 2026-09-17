/**
 * Direct-instantiation worker test — see biller-sync-worker.spec.ts header comment for why.
 */
import { BillerSimulatedFailureError } from './biller-simulated-failure.error';
import { BillerCustomerWorker } from './biller-customer-worker';

describe('BillerCustomerWorker', () => {
  const findRunByIdService = { main: jest.fn() };
  const findCustomerByIdService = { main: jest.fn() };
  const getDevicesService = { main: jest.fn() };
  const getTransitsService = { main: jest.fn() };
  const getServicesService = { main: jest.fn() };
  const getChargesService = { main: jest.fn() };
  const updateChargesService = { main: jest.fn() };
  const calculatorService = { main: jest.fn() };
  const invoiceComposer = { compose: jest.fn() };
  const progressService = { completeJob: jest.fn(), growStageTotal: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn(), closeRunIfNoUnresolvedErrors: jest.fn() };
  const incrementRunService = { main: jest.fn() };
  const getErrorsService = { main: jest.fn() };
  const updateErrorsService = { main: jest.fn() };
  const failureRecorder = { handleFailure: jest.fn() };
  const remittanceSettlementService = { settle: jest.fn() };
  const invoiceQueue = { add: jest.fn() };
  const db = { transaction: jest.fn((callback: (tx: unknown) => unknown) => callback('tx-handle')) };

  function buildWorker(): BillerCustomerWorker {
    return new BillerCustomerWorker(
      findRunByIdService as never,
      findCustomerByIdService as never,
      getDevicesService as never,
      getTransitsService as never,
      getServicesService as never,
      getChargesService as never,
      updateChargesService as never,
      calculatorService as never,
      invoiceComposer as never,
      progressService as never,
      rollupService as never,
      incrementRunService as never,
      getErrorsService as never,
      updateErrorsService as never,
      failureRecorder as never,
      remittanceSettlementService as never,
      db as never,
      invoiceQueue as never,
    );
  }

  beforeEach(() => {
    jest.resetAllMocks();
    findRunByIdService.main.mockResolvedValue({
      id: 'run-1',
      period: '202607',
      parameters: {
        vatRate: 0.21,
        vatRounding: 'TOTAL',
        dueDays: 30,
        invoiceNumberFormat: 'FRA-{seq}-{period}',
        prorationBase: 'MONTHLY',
      },
    });
    findCustomerByIdService.main.mockResolvedValue({
      id: 'customer-1',
      code: 'C001',
      taxId: 'B1',
      status: 'ACTIVE',
      deregisteredAt: null,
      isBillingFailureSimulated: false,
    });
    getDevicesService.main.mockResolvedValue([]);
    getTransitsService.main.mockResolvedValue([]);
    getServicesService.main.mockResolvedValue([]);
    getChargesService.main.mockResolvedValue([]);
    getErrorsService.main.mockResolvedValue([]);
    progressService.completeJob.mockResolvedValue({ jobsPending: 1, closed: false });
    db.transaction.mockImplementation((callback: (tx: unknown) => unknown) => callback('tx-handle'));
  });

  it('gathers the customer data, calls the calculator with it, and composes the invoice inside a transaction with the handle threaded as repositoryOptions.transaction', async () => {
    // Mutation this catches: composing the invoice OUTSIDE the transaction, or forwarding a
    // handlerMeta whose repositoryOptions.transaction is not the tx handle — either would defeat
    // the "one customer, one transaction" guarantee (design D2).
    getDevicesService.main.mockResolvedValue([{ id: 'device-1', tariff: { id: 'tariff-1' } }]);
    calculatorService.main.mockReturnValue({
      lines: [],
      netTotal: '0.00',
      taxTotal: '0.00',
      grossTotal: '0.00',
      toRefund: false,
    });
    invoiceComposer.compose.mockResolvedValue({ invoiceId: 'invoice-1', number: 'FRA-1', created: true });

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    expect(calculatorService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        period: '202607',
        customer: expect.objectContaining({ id: 'customer-1' }),
        devices: expect.arrayContaining([expect.objectContaining({ id: 'device-1' })]),
      }),
    );
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(invoiceComposer.compose).toHaveBeenCalledWith(
      expect.objectContaining({ runId: 'run-1', customerId: 'customer-1' }),
      expect.objectContaining({ repositoryOptions: expect.objectContaining({ transaction: 'tx-handle' }) }),
    );
  });

  it('throws BillerSimulatedFailureError and persists nothing for a customer whose simulated-failure switch is on', async () => {
    // Mutation this catches: silently skipping the customer instead of throwing — BullMQ's
    // retry/dead-letter machinery only engages on a real throw (spec: "the simulated failure
    // switch dead-letters its customer").
    findCustomerByIdService.main.mockResolvedValue({
      id: 'customer-1',
      status: 'ACTIVE',
      deregisteredAt: null,
      isBillingFailureSimulated: true,
    });

    await expect(buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' })).rejects.toBeInstanceOf(
      BillerSimulatedFailureError,
    );

    expect(db.transaction).not.toHaveBeenCalled();
    expect(invoiceComposer.compose).not.toHaveBeenCalled();
  });

  it('writes no invoice but still completes the CUSTOMER stage job when the calculator returns null (nothing to bill)', async () => {
    // Mutation this catches: treating a null draft as a failure (it is a normal, successful
    // outcome — CN-11) or still calling the composer with a null draft.
    calculatorService.main.mockReturnValue(null);

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    expect(invoiceComposer.compose).not.toHaveBeenCalled();
    expect(progressService.completeJob).toHaveBeenCalledWith('run-1', 'CUSTOMER');
    expect(incrementRunService.main).toHaveBeenCalledWith(
      { customersOk: 1 },
      { where: { id: { eq: 'run-1' } } },
    );
    // No invoice created ⇒ no invoicesCreated increment and no invoice job enqueued.
    expect(incrementRunService.main).not.toHaveBeenCalledWith(
      expect.objectContaining({ invoicesCreated: 1 }),
      expect.anything(),
    );
    expect(invoiceQueue.add).not.toHaveBeenCalled();
  });

  it('(F5) a FRESH customer (no prior unresolved error) with nothing to bill resolves its own reserved INVOICE slot directly', async () => {
    // Mutation this catches: never resolving the INVOICE slot for a nothing-to-bill customer —
    // the stage's reserved-slot total (set to the population size at CYCLE time) would then never
    // drain to zero for a run where every customer had nothing to bill, leaving the run stuck.
    calculatorService.main.mockReturnValue(null);
    getErrorsService.main.mockResolvedValue([]);

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    expect(progressService.completeJob).toHaveBeenCalledWith('run-1', 'INVOICE');
    expect(progressService.growStageTotal).not.toHaveBeenCalled();
  });

  it('(F5) settles the remittance when resolving its own nothing-to-bill INVOICE slot happens to close the stage', async () => {
    calculatorService.main.mockReturnValue(null);
    getErrorsService.main.mockResolvedValue([]);
    progressService.completeJob.mockImplementation((_runId: string, stage: string) =>
      Promise.resolve(stage === 'INVOICE' ? { jobsPending: 0, closed: true } : { jobsPending: 1, closed: false }),
    );

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    expect(remittanceSettlementService.settle).toHaveBeenCalledWith('run-1');
  });

  it('(F5) a RETRIED customer (prior unresolved error) with nothing to bill does NOT touch the INVOICE stage again — its slot was already resolved at dead-letter time', async () => {
    calculatorService.main.mockReturnValue(null);
    getErrorsService.main.mockResolvedValue([{ id: 'error-1', isResolved: false }]);

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    expect(progressService.completeJob).not.toHaveBeenCalledWith('run-1', 'INVOICE');
    expect(progressService.growStageTotal).not.toHaveBeenCalled();
  });

  it('(F5) a RETRIED customer that NOW produces an invoice reopens its INVOICE slot before enqueuing', async () => {
    // Mutation this catches: enqueuing the invoice job without growing the stage total back up —
    // the slot was closed once already (at the earlier dead-letter), so without this the stage's
    // jobsPending would never reflect this new invoice job, and the stage could close (and settle
    // the remittance) BEFORE this invoice actually completes.
    getErrorsService.main.mockResolvedValue([{ id: 'error-1', isResolved: false }]);
    calculatorService.main.mockReturnValue({
      lines: [],
      netTotal: '10.00',
      taxTotal: '2.10',
      grossTotal: '12.10',
      toRefund: false,
    });
    invoiceComposer.compose.mockResolvedValue({ invoiceId: 'invoice-1', number: 'FRA-1', created: true });

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    const growOrder = progressService.growStageTotal.mock.invocationCallOrder[0];
    const enqueueOrder = invoiceQueue.add.mock.invocationCallOrder[0];
    expect(progressService.growStageTotal).toHaveBeenCalledWith('run-1', 'INVOICE', 1);
    expect(growOrder).toBeLessThan(enqueueOrder);
  });

  it('(F5) spends this customer CUSTOMER slot only after the invoice job is safely enqueued', async () => {
    // Mutation this catches: decrementing the CUSTOMER stage before the enqueue. BullMQ retries a
    // job that throws, so accounting placed first is spent once per attempt while the work is not
    // done at all — the stage closes early and then goes negative, and the run can never close.
    // Redis is the dependency that fails intermittently here, so the enqueue belongs before every
    // counter, not after.
    calculatorService.main.mockReturnValue({
      lines: [],
      netTotal: '10.00',
      taxTotal: '2.10',
      grossTotal: '12.10',
      toRefund: false,
    });
    invoiceComposer.compose.mockResolvedValue({ invoiceId: 'invoice-1', number: 'FRA-1', created: true });
    invoiceQueue.add.mockRejectedValue(new Error('Redis is unreachable'));

    await expect(
      buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' }),
    ).rejects.toThrow('Redis is unreachable');

    expect(progressService.completeJob).not.toHaveBeenCalled();
    expect(incrementRunService.main).not.toHaveBeenCalled();
  });

  it('windows transits, services AND charges by the full last-day instant, independent of the process TZ (F1)', async () => {
    // Mutation this catches, cause A (timezone): deriving periodEnd via
    // `new Date(y, m, 0).toISOString()` — under a positive-offset TZ that construction loses the
    // last calendar day of the period (e.g. '202607' would read back as '2026-07-30'). The
    // positive offset that makes that construction fail comes from `test/jest-global-setup.ts`,
    // which pins TZ before the runtime starts — it cannot be pinned from inside a test, because
    // jest hands each test a detached copy of `process.env`.
    // Mutation this catches, cause B (bare date vs timestamptz): passing bare `periodStart`/
    // `periodEnd` ('2026-07-31') to the transits' or services' `occurredAt: { between }` — those
    // columns are `timestamp with time zone`, so Postgres casts the bare upper bound to midnight and
    // a row timestamped later on the last day falls outside. Charges use the SAME instant bounds;
    // `biller_charge.charged_at` is a `date` column, where Postgres casts each bound to its date part.
    calculatorService.main.mockReturnValue(null);

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    expect(getTransitsService.main).toHaveBeenCalledWith({
      where: {
        and: [
          { customerId: { eq: 'customer-1' } },
          { occurredAt: { between: ['2026-07-01T00:00:00.000Z', '2026-07-31T23:59:59.999Z'] } },
        ],
      },
    });
    expect(getServicesService.main).toHaveBeenCalledWith({
      where: {
        and: [
          { customerId: { eq: 'customer-1' } },
          { occurredAt: { between: ['2026-07-01T00:00:00.000Z', '2026-07-31T23:59:59.999Z'] } },
        ],
      },
    });
    expect(getChargesService.main).toHaveBeenCalledWith({
      where: {
        and: [
          { customerId: { eq: 'customer-1' } },
          { chargedAt: { between: ['2026-07-01T00:00:00.000Z', '2026-07-31T23:59:59.999Z'] } },
          { billedAt: { isNull: true } },
        ],
      },
    });
  });

  it('stamps billedAt AND the billing run reference on the consumed charges inside the SAME transaction as the invoice composition', async () => {
    // Mutation this catches: updating charges outside the transaction (or not at all) — a
    // rolled-back invoice would then leave charges wrongly marked billed, or a committed invoice
    // would leave them wrongly still pending. Also catches: stamping billedAt alone — without the
    // run reference, cancelling a LATER run for the same customer and period cannot tell this
    // charge apart from one a different run billed, and would revert it by mistake.
    getChargesService.main.mockResolvedValue([{ id: 'charge-1' }, { id: 'charge-2' }]);
    calculatorService.main.mockReturnValue({
      lines: [],
      netTotal: '10.00',
      taxTotal: '2.10',
      grossTotal: '12.10',
      toRefund: false,
    });
    invoiceComposer.compose.mockResolvedValue({ invoiceId: 'invoice-1', number: 'FRA-1', created: true });

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    expect(updateChargesService.main).toHaveBeenCalledWith(
      { billedAt: expect.any(String), billedByBillingRunId: 'run-1' },
      { where: { id: { in: ['charge-1', 'charge-2'] } } },
      undefined,
      expect.objectContaining({ repositoryOptions: expect.objectContaining({ transaction: 'tx-handle' }) }),
    );
  });

  it('enqueues the invoice job and increments the run counters when an invoice was actually created', async () => {
    calculatorService.main.mockReturnValue({
      lines: [],
      netTotal: '10.00',
      taxTotal: '2.10',
      grossTotal: '12.10',
      toRefund: false,
    });
    invoiceComposer.compose.mockResolvedValue({ invoiceId: 'invoice-1', number: 'FRA-1', created: true });

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    expect(invoiceQueue.add).toHaveBeenCalledWith('invoice', { runId: 'run-1', invoiceId: 'invoice-1' });
    expect(incrementRunService.main).toHaveBeenCalledWith(
      { invoicesCreated: 1 },
      { where: { id: { eq: 'run-1' } } },
    );
    // (F5) a FRESH customer's INVOICE slot was already reserved upfront by the cycle worker — no
    // growStageTotal call here; only a RETRY of a previously-dead-lettered customer reopens one.
    expect(progressService.growStageTotal).not.toHaveBeenCalled();
  });

  it('resolves a prior unresolved error for this customer and asks the rollup service to close the run', async () => {
    // Mutation this catches: never marking the error resolved on a successful retry — the run
    // would stay COMPLETED_WITH_ERRORS forever even after the customer is fixed (spec scenario
    // "A successful retry closes the run").
    getErrorsService.main.mockResolvedValue([{ id: 'error-1', isResolved: false }]);
    calculatorService.main.mockReturnValue(null);

    await buildWorker().dispatch({ runId: 'run-1', customerId: 'customer-1' });

    expect(updateErrorsService.main).toHaveBeenCalledWith(
      { isResolved: true, retriedAt: expect.any(String) },
      { where: { id: { eq: 'error-1' } } },
    );
    expect(rollupService.closeRunIfNoUnresolvedErrors).toHaveBeenCalledWith('run-1');
  });

  describe('onWorkerFailed()', () => {
    function job(overrides: Partial<{ attemptsMade: number; attempts: number }> = {}) {
      return {
        data: { runId: 'run-1', customerId: 'customer-1' },
        id: 'job-1',
        attemptsMade: overrides.attemptsMade ?? 3,
        opts: { attempts: overrides.attempts ?? 3 },
      };
    }

    it('(F5) resolves this customer\'s INVOICE slot on its FIRST dead-letter (no prior unresolved error existed)', async () => {
      // Mutation this catches: never resolving the slot — a permanently dead-lettered customer
      // would leave the INVOICE stage's reserved-slot total stuck one short forever, so the run
      // could never close and the run's OWN remittance could never settle (spec: "A run with
      // failures produces a partial remittance" — "the run does not wait for the failed customer").
      getErrorsService.main.mockResolvedValue([]);
      progressService.completeJob.mockResolvedValue({ jobsPending: 0, closed: true });

      await buildWorker().onWorkerFailed(job() as never, new Error('boom'));

      expect(progressService.completeJob).toHaveBeenCalledWith('run-1', 'INVOICE');
      expect(remittanceSettlementService.settle).toHaveBeenCalledWith('run-1');
    });

    it('(F5) does NOT resolve the INVOICE slot again on a SECOND dead-letter of the same customer (already resolved by the first)', async () => {
      // Mutation this catches: resolving the slot unconditionally on every dead-letter — a
      // customer retried and dead-lettered a second time would decrement the stage's jobsPending
      // TWICE for one customer, corrupting the counter (it could go negative or close the stage
      // prematurely while other customers are still in flight).
      getErrorsService.main.mockResolvedValue([{ id: 'error-1', isResolved: false }]);

      await buildWorker().onWorkerFailed(job() as never, new Error('boom'));

      expect(progressService.completeJob).not.toHaveBeenCalledWith('run-1', 'INVOICE');
      expect(remittanceSettlementService.settle).not.toHaveBeenCalled();
    });

    it('increments customersFailed and asks the rollup service to check completion once attempts are exhausted', async () => {
      getErrorsService.main.mockResolvedValue([]);

      await buildWorker().onWorkerFailed(job() as never, new Error('boom'));

      expect(incrementRunService.main).toHaveBeenCalledWith(
        { customersFailed: 1 },
        { where: { id: { eq: 'run-1' } } },
      );
      expect(rollupService.finalizeIfFullyClosed).toHaveBeenCalledWith('run-1');
    });

    it('does nothing while attempts remain (an intermediate attempt, not a dead-letter)', async () => {
      await buildWorker().onWorkerFailed(job({ attemptsMade: 1 }) as never, new Error('boom'));

      expect(incrementRunService.main).not.toHaveBeenCalled();
      expect(progressService.completeJob).not.toHaveBeenCalled();
      expect(rollupService.finalizeIfFullyClosed).not.toHaveBeenCalled();
    });
  });
});
