/**
 * Direct-instantiation worker test — see biller-sync-worker.spec.ts header comment for why.
 */
import { BillerRemittanceWorker } from './biller-remittance-worker';

describe('BillerRemittanceWorker', () => {
  const findRunByIdService = { main: jest.fn() };
  const getInvoicesService = { main: jest.fn() };
  const updateInvoicesService = { main: jest.fn() };
  const createRemittanceService = { main: jest.fn() };
  const getErrorsService = { main: jest.fn() };
  const progressService = { completeJob: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn() };
  const failureRecorder = { handleFailure: jest.fn() };

  function buildWorker(): BillerRemittanceWorker {
    return new BillerRemittanceWorker(
      findRunByIdService as never,
      getInvoicesService as never,
      updateInvoicesService as never,
      createRemittanceService as never,
      getErrorsService as never,
      progressService as never,
      rollupService as never,
      failureRecorder as never,
    );
  }

  beforeEach(() => {
    jest.resetAllMocks();
    findRunByIdService.main.mockResolvedValue({ id: 'run-1', period: '202607' });
    getInvoicesService.main.mockResolvedValue([]);
    getErrorsService.main.mockResolvedValue([]);
    progressService.completeJob.mockResolvedValue({ jobsPending: 0, closed: true });
  });

  it('collects only the invoices with the refund flag clear', async () => {
    // Mutation this catches: collecting every invoice regardless of `toRefund` — a refund-flagged
    // invoice must be excluded from both the collected set and the remittance total (CN-12).
    await buildWorker().dispatch({ runId: 'run-1' });

    expect(getInvoicesService.main).toHaveBeenCalledWith({
      where: { and: [{ billingRunId: { eq: 'run-1' } }, { toRefund: { eq: false } }] },
    });
  });

  it('writes the remittance as GENERATED with the collected invoice count and total, and stamps its reference onto each invoice', async () => {
    getInvoicesService.main.mockResolvedValue([
      { id: 'invoice-1', grossTotal: '121.00' },
      { id: 'invoice-2', grossTotal: '50.00' },
    ]);

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(createRemittanceService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        billingRunId: 'run-1',
        period: '202607',
        status: 'GENERATED',
        isPartial: false,
        invoiceCount: 2,
        totalAmount: '171.00',
      }),
    );
    expect(updateInvoicesService.main).toHaveBeenCalledWith(
      expect.objectContaining({ remittanceId: expect.any(String) }),
      { where: { id: { in: ['invoice-1', 'invoice-2'] } } },
    );
  });

  it('marks the remittance partial when the run had at least one dead-lettered job', async () => {
    // Mutation this catches: always writing isPartial:false — a run with a dead-lettered customer
    // must still produce a remittance, but flagged partial (spec: "A run with failures produces a
    // partial remittance").
    getInvoicesService.main.mockResolvedValue([{ id: 'invoice-1', grossTotal: '10.00' }]);
    getErrorsService.main.mockResolvedValue([{ id: 'error-1', isResolved: false }]);

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(createRemittanceService.main).toHaveBeenCalledWith(
      expect.objectContaining({ isPartial: true }),
    );
  });

  it('completes its own REMITTANCE stage job and finalizes the run', async () => {
    getInvoicesService.main.mockResolvedValue([]);

    await buildWorker().dispatch({ runId: 'run-1' });

    expect(progressService.completeJob).toHaveBeenCalledWith('run-1', 'REMITTANCE');
    expect(rollupService.finalizeIfFullyClosed).toHaveBeenCalledWith('run-1');
  });
});
