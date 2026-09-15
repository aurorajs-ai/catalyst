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
  const db = {
    transaction: jest.fn((callback: (tx: unknown) => unknown) => callback('tx-handle')),
  };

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
    db.transaction.mockImplementation((callback: (tx: unknown) => unknown) =>
      callback('tx-handle'),
    );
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
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction: 'tx-handle' }),
      }),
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

  it('clears billedAt AND the billing run reference on the charges this run billed, sets the run CANCELLED, and releases the period registry row', async () => {
    await buildHandler().main({ runId: 'run-1' });

    expect(updateChargesService.main).toHaveBeenCalledWith(
      { billedAt: null, billedByBillingRunId: null },
      { where: { billedByBillingRunId: { eq: 'run-1' } } },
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

  it("releases only the cancelled run's own reservation; a sibling cycle of the same period survives", async () => {
    // Mutation this catches: the pre-existing defect this task fixes — releasing by `period`
    // alone would empty the sibling's reservedPeriod too, letting it be re-billed while its
    // invoices are still standing.
    const runs: Record<
      string,
      { id: string; period: string; reservedPeriod: string | null; state: string }
    > = {
      'run-1': {
        id: 'run-1',
        period: '202607',
        reservedPeriod: '202607',
        state: BillerBillingRunStateEnum.COMPLETED,
      },
      'run-2': {
        id: 'run-2',
        period: '202607',
        reservedPeriod: '202607',
        state: BillerBillingRunStateEnum.COMPLETED,
      },
    };
    findRunByIdService.main.mockImplementation(async (runId: string) => runs[runId]);
    updateRunService.main.mockImplementation(
      async (payload: { id: string; reservedPeriod?: string | null }) => {
        runs[payload.id] = { ...runs[payload.id], ...payload };
      },
    );

    await buildHandler().main({ runId: 'run-1' });

    expect(runs['run-1'].reservedPeriod).toBeNull();
    expect(runs['run-2'].reservedPeriod).toBe('202607');
  });

  it('reverts only the charges THIS run itself billed, told apart by the run reference — not by the customer set and the period window', async () => {
    // Mutation this catches: the pre-existing defect scoped the revert by "customers on this
    // run's own invoices" intersected with a chargedAt window. That still over-reverts when a
    // customer was billed by an EARLIER run (a different cycle, or an earlier attempt) for the
    // same period and later moved onto THIS run: the earlier run's invoice still stands, but its
    // charges would be wrongly reopened because they share the customer and the period window.
    // Scoping by billedByBillingRunId is the only shape immune to that: only a charge THIS run
    // itself stamped is ever touched.
    await buildHandler().main({ runId: 'run-1' });

    expect(updateChargesService.main).toHaveBeenCalledWith(
      { billedAt: null, billedByBillingRunId: null },
      { where: { billedByBillingRunId: { eq: 'run-1' } } },
      undefined,
      expect.anything(),
    );
  });

  it('still reverts the charges this run billed even when the run produced no invoices', async () => {
    // A charge is scoped by `billedByBillingRunId`, never by the run's own invoices, so a run
    // whose invoices are already gone (or were never recorded) must not skip the revert: any
    // charge still carrying this run's id would otherwise stay billed forever.
    getInvoicesService.main.mockResolvedValue([]);

    await buildHandler().main({ runId: 'run-1' });

    expect(updateChargesService.main).toHaveBeenCalledWith(
      { billedAt: null, billedByBillingRunId: null },
      { where: { billedByBillingRunId: { eq: 'run-1' } } },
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
