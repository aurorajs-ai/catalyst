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
  const createRemittanceService = { main: jest.fn() };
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
      createRemittanceService as never,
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
    // second `remittanceQueue.add` would insert a second remittance row for the same run. The
    // fix: when an OPEN (GENERATED) remittance already exists for the run, JOIN the retried
    // invoice into it instead of enqueuing a second one (spec: "A retried invoice joins the
    // existing remittance"). The remittance must still be GENERATED — see the sibling describe
    // block below for what happens once it has been SENT.
    beforeEach(() => {
      progressService.completeJob.mockResolvedValue({ jobsPending: 0, closed: true });
      getRemittancesService.main.mockResolvedValue([
        { id: 'remittance-1', status: 'GENERATED', period: '202607', invoiceCount: 6, totalAmount: '600.00' },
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

  describe("when the run's only remittance has already been SENT", () => {
    // The product owner settled that "complementary remittance" is not a special kind of row —
    // it is simply ANOTHER remittance for the run. Once the run's remittance has been sent, no
    // further invoice can join it (the bank already has the file), so a retried invoice must
    // produce a NEW remittance instead of reopening the sent one.
    beforeEach(() => {
      progressService.completeJob.mockResolvedValue({ jobsPending: 0, closed: true });
      getRemittancesService.main.mockResolvedValue([
        { id: 'remittance-sent', status: 'SENT', period: '202607', invoiceCount: 6, totalAmount: '600.00' },
      ]);
      findInvoiceByIdService.main.mockResolvedValue({ id: 'invoice-7', toRefund: false, grossTotal: '100.00' });
    });

    it('creates a second remittance for the run and joins the retried invoice into it, not into the sent one', async () => {
      // Mutation this catches: reverting to "join whatever remittance exists regardless of
      // status" — that would reopen a remittance whose SEPA file was already sent to the bank.
      await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-7' });

      expect(createRemittanceService.main).toHaveBeenCalledTimes(1);
      const [newRemittancePayload] = createRemittanceService.main.mock.calls[0];
      expect(newRemittancePayload).toMatchObject({
        billingRunId: 'run-1',
        period: '202607',
        status: 'GENERATED',
        isPartial: false,
        invoiceCount: 1,
        totalAmount: 100,
      });
      expect(newRemittancePayload.id).not.toBe('remittance-sent');

      expect(updateInvoicesService.main).toHaveBeenCalledWith(
        { remittanceId: newRemittancePayload.id },
        { where: { id: { eq: 'invoice-7' } } },
      );
      // The new remittance is created already carrying the joined invoice's count and total, so
      // no separate update of the (brand-new) remittance row follows.
      expect(updateRemittanceByIdService.main).not.toHaveBeenCalled();
    });

    it('does NOT enqueue a REMITTANCE stage job for the new remittance', async () => {
      // Mutation this catches: treating "all remittances SENT" the same as "no remittance yet",
      // which would grow the REMITTANCE stage total and enqueue a second stage job.
      await buildWorker().dispatch({ runId: 'run-1', invoiceId: 'invoice-7' });

      expect(remittanceQueue.add).not.toHaveBeenCalled();
      expect(progressService.growStageTotal).not.toHaveBeenCalledWith('run-1', 'REMITTANCE', 1);
    });
  });
});
