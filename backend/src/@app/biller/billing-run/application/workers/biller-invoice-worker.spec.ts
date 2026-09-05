/**
 * Direct-instantiation worker test — see biller-sync-worker.spec.ts header comment for why.
 */
import { BillerInvoiceWorker } from './biller-invoice-worker';

describe('BillerInvoiceWorker', () => {
  const progressService = { completeJob: jest.fn(), growStageTotal: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn() };
  const failureRecorder = { handleFailure: jest.fn() };
  const remittanceSettlementService = { settle: jest.fn() };
  const pdfQueue = { add: jest.fn() };

  function buildWorker(): BillerInvoiceWorker {
    return new BillerInvoiceWorker(
      progressService as never,
      rollupService as never,
      failureRecorder as never,
      remittanceSettlementService as never,
      pdfQueue as never,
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

  it('delegates remittance settlement to BillerBillingRunRemittanceSettlementService ONLY when the INVOICE stage genuinely closes', async () => {
    // Mutation this catches: calling settle() unconditionally (every invoice would attempt a
    // settlement) or never calling it (the run would never produce a remittance).
    progressService.completeJob.mockResolvedValue({ jobsPending: 0, closed: true });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(remittanceSettlementService.settle).toHaveBeenCalledWith('run-1', 'invoice-1');
  });

  it('does NOT settle the remittance while the INVOICE stage has not (yet) closed', async () => {
    progressService.completeJob.mockResolvedValue({ jobsPending: 2, closed: false });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(remittanceSettlementService.settle).not.toHaveBeenCalled();
  });

  it('asks the rollup service to check completion after every dispatch', async () => {
    progressService.completeJob.mockResolvedValue({ jobsPending: 1, closed: false });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(rollupService.finalizeIfFullyClosed).toHaveBeenCalledWith('run-1');
  });

  describe('onWorkerFailed()', () => {
    it('asks the rollup service to check completion once the INVOICE job dead-letters', async () => {
      const job = { data: { runId: 'run-1' }, id: 'job-1', attemptsMade: 3, opts: { attempts: 3 } };

      await buildWorker().onWorkerFailed(job as never, new Error('boom'));

      expect(failureRecorder.handleFailure).toHaveBeenCalledWith(
        expect.objectContaining({ runId: 'run-1', stage: 'INVOICE' }),
      );
      expect(rollupService.finalizeIfFullyClosed).toHaveBeenCalledWith('run-1');
    });

    it('does NOT check completion while attempts remain', async () => {
      const job = { data: { runId: 'run-1' }, id: 'job-1', attemptsMade: 1, opts: { attempts: 3 } };

      await buildWorker().onWorkerFailed(job as never, new Error('boom'));

      expect(rollupService.finalizeIfFullyClosed).not.toHaveBeenCalled();
    });
  });
});
