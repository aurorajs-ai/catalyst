/**
 * Direct-instantiation worker test — see biller-sync-worker.spec.ts header comment for why.
 */
import { BillerInvoiceWorker } from './biller-invoice-worker';

describe('BillerInvoiceWorker', () => {
  const progressService = { completeJob: jest.fn(), growStageTotal: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn() };
  const failureRecorder = { handleFailure: jest.fn() };
  const pdfQueue = { add: jest.fn() };
  const remittanceQueue = { add: jest.fn() };

  function buildWorker(): BillerInvoiceWorker {
    return new BillerInvoiceWorker(
      progressService as never,
      rollupService as never,
      failureRecorder as never,
      pdfQueue as never,
      remittanceQueue as never,
    );
  }

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('enqueues the pdf job for every invoice, growing the PDF stage total', async () => {
    progressService.completeJob.mockResolvedValue({ jobsPending: 3, closed: false });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(progressService.growStageTotal).toHaveBeenCalledWith('run-1', 'PDF', 1);
    expect(pdfQueue.add).toHaveBeenCalledWith('pdf', { runId: 'run-1', invoiceId: 'invoice-1' });
  });

  it('enqueues the single remittance job ONLY when the INVOICE stage pending count reaches zero', async () => {
    // Mutation this catches: enqueuing the remittance job unconditionally (every invoice would
    // spawn its own remittance) or never enqueuing it (the run would never produce one).
    progressService.completeJob.mockResolvedValue({ jobsPending: 0, closed: true });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(progressService.growStageTotal).toHaveBeenCalledWith('run-1', 'REMITTANCE', 1);
    expect(remittanceQueue.add).toHaveBeenCalledTimes(1);
    expect(remittanceQueue.add).toHaveBeenCalledWith('remittance', { runId: 'run-1' });
  });

  it('does NOT enqueue the remittance job while other invoice jobs are still pending', async () => {
    progressService.completeJob.mockResolvedValue({ jobsPending: 2, closed: false });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(remittanceQueue.add).not.toHaveBeenCalled();
  });
});
