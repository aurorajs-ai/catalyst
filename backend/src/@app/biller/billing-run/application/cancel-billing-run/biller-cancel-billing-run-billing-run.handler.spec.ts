import { ConflictException } from '@nestjs/common';

import { BillerBillingRunStateEnum } from '@api/graphql';

import { BillerCancelBillingRunBillingRunHandler } from './biller-cancel-billing-run-billing-run.handler';

describe('BillerCancelBillingRunBillingRunHandler', () => {
  const findRunByIdService = { main: jest.fn() };
  const getInvoicesService = { main: jest.fn() };
  const deleteInvoiceLinesService = { main: jest.fn() };
  const deleteInvoicesService = { main: jest.fn() };
  const deleteRemittancesService = { main: jest.fn() };
  const updateChargesService = { main: jest.fn() };
  const updateRunService = { main: jest.fn() };
  const db = { transaction: jest.fn((callback: (tx: unknown) => unknown) => callback('tx-handle')) };

  function buildHandler(): BillerCancelBillingRunBillingRunHandler {
    return new BillerCancelBillingRunBillingRunHandler(
      findRunByIdService as never,
      getInvoicesService as never,
      deleteInvoiceLinesService as never,
      deleteInvoicesService as never,
      deleteRemittancesService as never,
      updateChargesService as never,
      updateRunService as never,
      db as never,
    );
  }

  beforeEach(() => {
    jest.resetAllMocks();
    findRunByIdService.main.mockResolvedValue({
      id: 'run-1',
      period: '202607',
      state: BillerBillingRunStateEnum.COMPLETED,
    });
    getInvoicesService.main.mockResolvedValue([
      { id: 'invoice-1', customerId: 'customer-1' },
      { id: 'invoice-2', customerId: 'customer-2' },
    ]);
    db.transaction.mockImplementation((callback: (tx: unknown) => unknown) => callback('tx-handle'));
  });

  it('deletes lines, then invoices, then the remittance, all inside ONE transaction, in that order', async () => {
    // Mutation this catches: deleting invoices BEFORE their lines (the lines' FK-less relation
    // means nothing stops the delete, but it inverts the order design D8 specifies) or running any
    // of these deletes outside the shared transaction.
    await buildHandler().main({ runId: 'run-1' });

    expect(db.transaction).toHaveBeenCalledTimes(1);
    const linesOrder = deleteInvoiceLinesService.main.mock.invocationCallOrder[0];
    const invoicesOrder = deleteInvoicesService.main.mock.invocationCallOrder[0];
    const remittanceOrder = deleteRemittancesService.main.mock.invocationCallOrder[0];
    expect(linesOrder).toBeLessThan(invoicesOrder);
    expect(invoicesOrder).toBeLessThan(remittanceOrder);

    expect(deleteInvoiceLinesService.main).toHaveBeenCalledWith(
      { where: { invoiceId: { in: ['invoice-1', 'invoice-2'] } } },
      undefined,
      expect.objectContaining({ repositoryOptions: expect.objectContaining({ transaction: 'tx-handle' }) }),
    );
    expect(deleteInvoicesService.main).toHaveBeenCalledWith(
      { where: { billingRunId: { eq: 'run-1' } } },
      undefined,
      expect.anything(),
    );
    expect(deleteRemittancesService.main).toHaveBeenCalledWith(
      { where: { billingRunId: { eq: 'run-1' } } },
      undefined,
      expect.anything(),
    );
  });

  it('clears billedAt on the charges the run consumed, sets the run CANCELLED, and releases the period registry row', async () => {
    await buildHandler().main({ runId: 'run-1' });

    expect(updateChargesService.main).toHaveBeenCalledWith(
      { billedAt: null },
      expect.objectContaining({
        where: {
          and: [
            { customerId: { in: ['customer-1', 'customer-2'] } },
            expect.objectContaining({}),
            { billedAt: { isNull: false } },
          ],
        },
      }),
      undefined,
      expect.anything(),
    );
    expect(updateRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'run-1',
        state: BillerBillingRunStateEnum.CANCELLED,
        cancelledAt: expect.any(String),
        reservedPeriod: null,
      }),
      undefined,
      expect.anything(),
    );
  });

  it('releases only the cancelled run\'s own reservation; a sibling cycle of the same period survives', async () => {
    // Mutation this catches: the pre-existing defect this task fixes — releasing by `period`
    // alone would empty the sibling's reservedPeriod too, letting it be re-billed while its
    // invoices are still standing.
    const runs: Record<string, { id: string; period: string; reservedPeriod: string | null; state: string }> = {
      'run-1': { id: 'run-1', period: '202607', reservedPeriod: '202607', state: BillerBillingRunStateEnum.COMPLETED },
      'run-2': { id: 'run-2', period: '202607', reservedPeriod: '202607', state: BillerBillingRunStateEnum.COMPLETED },
    };
    findRunByIdService.main.mockImplementation(async (runId: string) => runs[runId]);
    updateRunService.main.mockImplementation(async (payload: { id: string; reservedPeriod?: string | null }) => {
      runs[payload.id] = { ...runs[payload.id], ...payload };
    });

    await buildHandler().main({ runId: 'run-1' });

    expect(runs['run-1'].reservedPeriod).toBeNull();
    expect(runs['run-2'].reservedPeriod).toBe('202607');
  });

  it("reverts only the cancelled run's own customers; a sibling cycle's charges for the same period stay billed", async () => {
    // Mutation this catches: scoping the revert by the period window alone (the pre-existing
    // defect) would also clear billedAt on customer-3's charges, even though customer-3 belongs to
    // a different cycle's run and its invoices still stand.
    getInvoicesService.main.mockResolvedValue([{ id: 'invoice-1', customerId: 'customer-1' }]);

    await buildHandler().main({ runId: 'run-1' });

    expect(updateChargesService.main).toHaveBeenCalledWith(
      { billedAt: null },
      expect.objectContaining({
        where: expect.objectContaining({
          and: expect.arrayContaining([{ customerId: { in: ['customer-1'] } }]),
        }),
      }),
      undefined,
      expect.anything(),
    );
    expect(updateChargesService.main).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        where: expect.objectContaining({
          and: expect.arrayContaining([{ customerId: { in: ['customer-3'] } }]),
        }),
      }),
      expect.anything(),
      expect.anything(),
    );
  });

  it('skips the charges revert entirely when the run produced no invoices', async () => {
    getInvoicesService.main.mockResolvedValue([]);

    await buildHandler().main({ runId: 'run-1' });

    expect(updateChargesService.main).not.toHaveBeenCalled();
  });

  it('reverts charges by the full last-day instant window, independent of the process TZ (F1)', async () => {
    // Mutation this catches, cause A (timezone): deriving periodEnd via
    // `new Date(y, m, 0).toISOString()` under a positive-offset TZ loses the last calendar day.
    // Mutation this catches, cause B (bare date vs timestamptz): a bare calendar-date upper bound
    // against `biller_charge.charged_at` (timestamptz) casts to midnight, excluding a charge
    // timestamped later on the last day of the period from the revert.
    // The positive offset cause A needs comes from `test/jest-global-setup.ts`, which pins TZ
    // before the runtime starts; a test cannot pin it, because jest hands each test a detached
    // copy of `process.env`.
    await buildHandler().main({ runId: 'run-1' });

    expect(updateChargesService.main).toHaveBeenCalledWith(
      { billedAt: null },
      {
        where: {
          and: [
            { customerId: { in: ['customer-1', 'customer-2'] } },
            { chargedAt: { between: ['2026-07-01T00:00:00.000Z', '2026-07-31T23:59:59.999Z'] } },
            { billedAt: { isNull: false } },
          ],
        },
      },
      undefined,
      expect.anything(),
    );
  });

  it('refuses a run that has not reached COMPLETED or COMPLETED_WITH_ERRORS, and deletes nothing', async () => {
    findRunByIdService.main.mockResolvedValue({
      id: 'run-1',
      period: '202607',
      state: BillerBillingRunStateEnum.IN_PROGRESS,
    });

    await expect(buildHandler().main({ runId: 'run-1' })).rejects.toBeInstanceOf(ConflictException);

    expect(db.transaction).not.toHaveBeenCalled();
    expect(deleteInvoicesService.main).not.toHaveBeenCalled();
  });

  it('rolls back the whole transaction when a step fails part way through', async () => {
    // Mutation this catches: catching the error and completing anyway — design D8 requires "all
    // or nothing"; a partial deletion is worse than no deletion.
    db.transaction.mockImplementation(async (callback: (tx: unknown) => unknown) => {
      return callback('tx-handle');
    });
    deleteRemittancesService.main.mockRejectedValue(new Error('boom'));

    await expect(buildHandler().main({ runId: 'run-1' })).rejects.toThrow('boom');

    // The run must NOT have been marked CANCELLED — that write comes after the failing step.
    expect(updateRunService.main).not.toHaveBeenCalled();
  });
});
