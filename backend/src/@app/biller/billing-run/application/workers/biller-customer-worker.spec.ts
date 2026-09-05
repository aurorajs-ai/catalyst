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

  it('stamps billedAt on the consumed charges inside the SAME transaction as the invoice composition', async () => {
    // Mutation this catches: updating charges outside the transaction (or not at all) — a
    // rolled-back invoice would then leave charges wrongly marked billed, or a committed invoice
    // would leave them wrongly still pending.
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
      { billedAt: expect.any(String) },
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
});
