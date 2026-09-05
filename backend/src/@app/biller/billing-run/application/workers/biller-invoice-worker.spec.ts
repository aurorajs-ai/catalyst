/**
 * Direct-instantiation worker test — see biller-sync-worker.spec.ts header comment for why.
 */
import { BillerInvoiceWorker } from './biller-invoice-worker';

describe('BillerInvoiceWorker', () => {
  const progressService = { completeJob: jest.fn(), growStageTotal: jest.fn() };
  const rollupService = { finalizeIfFullyClosed: jest.fn() };
  const failureRecorder = { handleFailure: jest.fn() };
  const getRemittancesService = { main: jest.fn() };
  const findInvoiceByIdService = { main: jest.fn() };
  const updateInvoicesService = { main: jest.fn() };
  const updateRemittanceByIdService = { main: jest.fn() };
  const pdfQueue = { add: jest.fn() };
  const remittanceQueue = { add: jest.fn() };

  function buildWorker(): BillerInvoiceWorker {
    return new BillerInvoiceWorker(
      progressService as never,
      rollupService as never,
      failureRecorder as never,
      getRemittancesService as never,
      findInvoiceByIdService as never,
      updateInvoicesService as never,
      updateRemittanceByIdService as never,
      pdfQueue as never,
      remittanceQueue as never,
    );
  }

  beforeEach(() => {
    jest.resetAllMocks();
    getRemittancesService.main.mockResolvedValue([]);
  });

  it('enqueues the pdf job for every invoice, growing the PDF stage total', async () => {
    progressService.completeJob.mockResolvedValue({ jobsPending: 3, closed: false });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(progressService.growStageTotal).toHaveBeenCalledWith('run-1', 'PDF', 1);
    expect(pdfQueue.add).toHaveBeenCalledWith('pdf', { runId: 'run-1', invoiceId: 'invoice-1' });
  });

  it('enqueues the single remittance job ONLY when the INVOICE stage pending count reaches zero, and none exists yet', async () => {
    // Mutation this catches: enqueuing the remittance job unconditionally (every invoice would
    // spawn its own remittance) or never enqueuing it (the run would never produce one).
    progressService.completeJob.mockResolvedValue({ jobsPending: 0, closed: true });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(getRemittancesService.main).toHaveBeenCalledWith({
      where: { billingRunId: { eq: 'run-1' } },
    });
    expect(progressService.growStageTotal).toHaveBeenCalledWith('run-1', 'REMITTANCE', 1);
    expect(remittanceQueue.add).toHaveBeenCalledTimes(1);
    expect(remittanceQueue.add).toHaveBeenCalledWith('remittance', { runId: 'run-1' });
  });

  it('does NOT enqueue the remittance job while other invoice jobs are still pending', async () => {
    progressService.completeJob.mockResolvedValue({ jobsPending: 2, closed: false });

    await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-1' });

    expect(remittanceQueue.add).not.toHaveBeenCalled();
  });

  describe('when the INVOICE stage drains a SECOND time (a retried customer reopened it)', () => {
    // F4: retrying a dead-lettered customer re-opens the INVOICE stage; when it drains again, a
    // second `remittanceQueue.add` would insert a second remittance row for the same run and
    // violate its unique index, dead-lettering the remittance job. The fix: when a remittance
    // already exists for the run, JOIN the retried invoice into it instead of enqueuing a second
    // one (spec: "A retried invoice joins the existing remittance").
    beforeEach(() => {
      progressService.completeJob.mockResolvedValue({ jobsPending: 0, closed: true });
      getRemittancesService.main.mockResolvedValue([
        { id: 'remittance-1', invoiceCount: 6, totalAmount: '600.00' },
      ]);
    });

    it('does NOT enqueue a second remittance job', async () => {
      // Mutation this catches: reverting to the unconditional enqueue — the exact defect that
      // dead-letters the remittance worker on a duplicate-key insert.
      findInvoiceByIdService.main.mockResolvedValue({ id: 'invoice-7', toRefund: false, grossTotal: '100.00' });

      await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-7' });

      expect(remittanceQueue.add).not.toHaveBeenCalled();
      expect(progressService.growStageTotal).not.toHaveBeenCalledWith('run-1', 'REMITTANCE', 1);
    });

    it('joins the retried invoice into the existing remittance, growing its count and total', async () => {
      findInvoiceByIdService.main.mockResolvedValue({ id: 'invoice-7', toRefund: false, grossTotal: '100.00' });

      await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-7' });

      expect(updateInvoicesService.main).toHaveBeenCalledWith(
        { remittanceId: 'remittance-1' },
        { where: { id: { eq: 'invoice-7' } } },
      );
      expect(updateRemittanceByIdService.main).toHaveBeenCalledWith({
        id: 'remittance-1',
        invoiceCount: 7,
        totalAmount: 700,
      });
    });

    it('does NOT join a refund-flagged invoice into the remittance', async () => {
      // Mutation this catches: joining every retried invoice regardless of toRefund — a
      // refund-flagged invoice must stay excluded from the remittance (CN-12), exactly like the
      // remittance worker's own initial collection filter.
      findInvoiceByIdService.main.mockResolvedValue({ id: 'invoice-7', toRefund: true, grossTotal: '-50.00' });

      await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-7' });

      expect(updateInvoicesService.main).not.toHaveBeenCalled();
      expect(updateRemittanceByIdService.main).not.toHaveBeenCalled();
    });
  });
});
