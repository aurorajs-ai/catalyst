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
    // Default: the dead-letter happened but did NOT drain the stage. Each test that cares about
    // the drain overrides this.
    failureRecorder.handleFailure.mockResolvedValue({ deadLettered: true, closed: false });
  });

  it('enqueues the pdf job for every invoice, growing the PDF stage total', async () => {
    progressService.completeJob.mockResolvedValue({ jobsPending: 3, closed: false });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(progressService.growStageTotal).toHaveBeenCalledWith('run-1', 'PDF', 1);
    expect(pdfQueue.add).toHaveBeenCalledWith('pdf', { runId: 'run-1', invoiceId: 'invoice-1' });
  });

  it('spends this job reserved INVOICE slot only after the pdf job is safely enqueued', async () => {
    // Mutation this catches: decrementing the INVOICE stage BEFORE the enqueue. BullMQ retries a
    // job that throws, so a `process()` whose accounting runs first spends one reserved slot per
    // attempt: three attempts plus the dead-letter's own failJob make four decrements for one
    // invoice. The stage then closes while other customers are still in flight — the premature
    // close F5 exists to remove — and afterwards goes negative, so the run can never be closed.
    progressService.completeJob.mockResolvedValue({ jobsPending: 3, closed: false });
    pdfQueue.add.mockRejectedValue(new Error('Redis is unreachable'));

    await expect(
      buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' }),
    ).rejects.toThrow('Redis is unreachable');

    expect(progressService.completeJob).not.toHaveBeenCalled();
    expect(remittanceSettlementService.settle).not.toHaveBeenCalled();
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

    it('settles the remittance when the DEAD-LETTERED job is the one that drains the INVOICE stage', async () => {
      // Mutation this catches: discarding handleFailure's result. F5 says whoever drains the
      // INVOICE stage settles the remittance, and a dead-letter drains it exactly like a success
      // does — through failJob instead of completeJob. Without this, a run whose LAST invoice job
      // dead-letters finishes COMPLETED_WITH_ERRORS carrying zero remittance rows, while its
      // other invoices are perfectly collectible. The spec requires the opposite: "A run with
      // failures produces a partial remittance".
      failureRecorder.handleFailure.mockResolvedValue({ deadLettered: true, closed: true });
      const job = { data: { runId: 'run-1' }, id: 'job-1', attemptsMade: 3, opts: { attempts: 3 } };

      await buildWorker().onWorkerFailed(job as never, new Error('boom'));

      expect(remittanceSettlementService.settle).toHaveBeenCalledWith('run-1');
    });

    it('does NOT settle when the dead-letter leaves the INVOICE stage still pending', async () => {
      failureRecorder.handleFailure.mockResolvedValue({ deadLettered: true, closed: false });
      const job = { data: { runId: 'run-1' }, id: 'job-1', attemptsMade: 3, opts: { attempts: 3 } };

      await buildWorker().onWorkerFailed(job as never, new Error('boom'));

      expect(remittanceSettlementService.settle).not.toHaveBeenCalled();
    });

    it('does NOT check completion while attempts remain', async () => {
      failureRecorder.handleFailure.mockResolvedValue({ deadLettered: false, closed: false });
      const job = { data: { runId: 'run-1' }, id: 'job-1', attemptsMade: 1, opts: { attempts: 3 } };

      await buildWorker().onWorkerFailed(job as never, new Error('boom'));

      expect(rollupService.finalizeIfFullyClosed).not.toHaveBeenCalled();
      expect(remittanceSettlementService.settle).not.toHaveBeenCalled();
    });
  });
});
