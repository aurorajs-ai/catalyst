import { BillerRemittanceStatusEnum } from '@api/graphql';

import { BillerBillingRunRemittanceSettlementService } from './biller-billing-run-remittance-settlement.service';

describe('BillerBillingRunRemittanceSettlementService', () => {
  const progressService = { growStageTotal: jest.fn() };
  const getErrorsService = { main: jest.fn() };
  const getRemittancesService = { main: jest.fn() };
  const findInvoiceByIdService = { main: jest.fn() };
  const updateInvoicesService = { main: jest.fn() };
  const updateRemittanceByIdService = { main: jest.fn() };
  const createRemittanceService = { main: jest.fn() };
  const remittanceQueue = { add: jest.fn() };

  let service: BillerBillingRunRemittanceSettlementService;

  beforeEach(() => {
    jest.clearAllMocks();
    getRemittancesService.main.mockResolvedValue([]);
    getErrorsService.main.mockResolvedValue([]);

    service = new BillerBillingRunRemittanceSettlementService(
      progressService as never,
      getErrorsService as never,
      getRemittancesService as never,
      findInvoiceByIdService as never,
      updateInvoicesService as never,
      updateRemittanceByIdService as never,
      createRemittanceService as never,
      remittanceQueue as never,
    );
  });

  it('enqueues the single remittance job when no remittance exists yet for the run', async () => {
    await service.settle('run-1', 'invoice-1');

    expect(progressService.growStageTotal).toHaveBeenCalledWith('run-1', 'REMITTANCE', 1);
    expect(remittanceQueue.add).toHaveBeenCalledWith('remittance', { runId: 'run-1' });
    expect(findInvoiceByIdService.main).not.toHaveBeenCalled();
  });

  it('enqueues the remittance job even with no invoiceId (a dead-lettered or nothing-to-bill customer closed the last slot)', async () => {
    // Mutation this catches: requiring an invoiceId to trigger the first-ever settlement — the
    // slot that drains the INVOICE stage to zero is not always a real invoice completion (design
    // F5's reserved-slot accounting resolves a customer's slot on dead-letter too).
    await service.settle('run-1', undefined);

    expect(remittanceQueue.add).toHaveBeenCalledWith('remittance', { runId: 'run-1' });
  });

  it('joins the invoice into the existing GENERATED remittance when one is already open', async () => {
    getRemittancesService.main.mockResolvedValue([
      { id: 'remittance-1', status: BillerRemittanceStatusEnum.GENERATED, period: '202607', invoiceCount: 6, totalAmount: '600.00' },
    ]);
    findInvoiceByIdService.main.mockResolvedValue({ id: 'invoice-7', toRefund: false, grossTotal: '100.00' });

    await service.settle('run-1', 'invoice-7');

    expect(updateInvoicesService.main).toHaveBeenCalledWith(
      { remittanceId: 'remittance-1' },
      { where: { id: { eq: 'invoice-7' } } },
    );
    expect(updateRemittanceByIdService.main).toHaveBeenCalledWith({
      id: 'remittance-1',
      invoiceCount: 7,
      totalAmount: '700.00',
    });
  });

  it('accumulates the total exactly, where double addition would drift (design D3)', async () => {
    // Mutation this catches: `Number(total) + Number(grossTotal)`, which yields
    // 8.299999999999999 here and writes a total the remittance's own invoices do not sum to.
    getRemittancesService.main.mockResolvedValue([
      { id: 'remittance-1', status: BillerRemittanceStatusEnum.GENERATED, period: '202607', invoiceCount: 1, totalAmount: '8.20' },
    ]);
    findInvoiceByIdService.main.mockResolvedValue({ id: 'invoice-2', toRefund: false, grossTotal: '0.10' });

    await service.settle('run-1', 'invoice-2');

    expect(updateRemittanceByIdService.main).toHaveBeenCalledWith({
      id: 'remittance-1',
      invoiceCount: 2,
      totalAmount: '8.30',
    });
  });

  it('does NOT join a refund-flagged invoice', async () => {
    getRemittancesService.main.mockResolvedValue([
      { id: 'remittance-1', status: BillerRemittanceStatusEnum.GENERATED, period: '202607', invoiceCount: 6, totalAmount: '600.00' },
    ]);
    findInvoiceByIdService.main.mockResolvedValue({ id: 'invoice-7', toRefund: true, grossTotal: '-50.00' });

    await service.settle('run-1', 'invoice-7');

    expect(updateInvoicesService.main).not.toHaveBeenCalled();
    expect(updateRemittanceByIdService.main).not.toHaveBeenCalled();
  });

  it('creates a NEW remittance when every existing one for the run has already been SENT', async () => {
    getRemittancesService.main.mockResolvedValue([
      { id: 'remittance-sent', status: BillerRemittanceStatusEnum.SENT, period: '202607', invoiceCount: 6, totalAmount: '600.00' },
    ]);
    findInvoiceByIdService.main.mockResolvedValue({ id: 'invoice-7', toRefund: false, grossTotal: '100.00' });

    await service.settle('run-1', 'invoice-7');

    expect(createRemittanceService.main).toHaveBeenCalledTimes(1);
    const [payload] = createRemittanceService.main.mock.calls[0];
    expect(payload).toMatchObject({
      billingRunId: 'run-1',
      status: BillerRemittanceStatusEnum.GENERATED,
      invoiceCount: 1,
      totalAmount: '100.00',
    });
    expect(payload.id).not.toBe('remittance-sent');
    expect(payload.isPartial).toBe(false);
    expect(updateInvoicesService.main).toHaveBeenCalledWith(
      { remittanceId: payload.id },
      { where: { id: { eq: 'invoice-7' } } },
    );
  });

  it('flags the NEW remittance partial when the run still holds dead-lettered jobs', async () => {
    // Mutation this catches: hardcoding isPartial: false on the new-remittance branch. The
    // primary remittance derives the flag from the run's error rows, and a remittance produced
    // for a run that still holds unrecovered failures is partial by the same definition —
    // reporting it complete tells the operator the run finished cleanly when it did not.
    getRemittancesService.main.mockResolvedValue([
      { id: 'remittance-sent', status: BillerRemittanceStatusEnum.SENT, period: '202607', invoiceCount: 6, totalAmount: '600.00' },
    ]);
    findInvoiceByIdService.main.mockResolvedValue({ id: 'invoice-7', toRefund: false, grossTotal: '100.00' });
    getErrorsService.main.mockResolvedValue([{ id: 'error-1' }]);

    await service.settle('run-1', 'invoice-7');

    const [payload] = createRemittanceService.main.mock.calls[0];
    expect(payload.isPartial).toBe(true);
  });

  it('does nothing when the closure carries no invoiceId AND a remittance already exists (nothing new to join)', async () => {
    getRemittancesService.main.mockResolvedValue([
      { id: 'remittance-1', status: BillerRemittanceStatusEnum.GENERATED, period: '202607', invoiceCount: 6, totalAmount: '600.00' },
    ]);

    await service.settle('run-1', undefined);

    expect(findInvoiceByIdService.main).not.toHaveBeenCalled();
    expect(updateInvoicesService.main).not.toHaveBeenCalled();
    expect(createRemittanceService.main).not.toHaveBeenCalled();
  });
});
