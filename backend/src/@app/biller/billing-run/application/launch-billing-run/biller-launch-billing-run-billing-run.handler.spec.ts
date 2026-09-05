import { ConflictException } from '@nestjs/common';

import { BillerBillingRunStateEnum } from '@api/graphql';

import { BillerLaunchBillingRunBillingRunHandler } from './biller-launch-billing-run-billing-run.handler';

describe('BillerLaunchBillingRunBillingRunHandler', () => {
  const parameterReader = { main: jest.fn() };
  const getBillingPeriodsService = { main: jest.fn() };
  const createRunService = { main: jest.fn() };
  const createBillingPeriodService = { main: jest.fn() };
  const findRunByIdService = { main: jest.fn() };
  const syncQueue = { add: jest.fn() };
  const db = { transaction: jest.fn((callback: (tx: unknown) => unknown) => callback('tx-handle')) };

  const PARAMETERS = {
    vatRate: 0.21,
    vatRounding: 'TOTAL',
    dueDays: 30,
    invoiceNumberFormat: 'FRA-{seq}-{period}',
    prorationBase: 'MONTHLY',
  };

  function buildHandler(): BillerLaunchBillingRunBillingRunHandler {
    return new BillerLaunchBillingRunBillingRunHandler(
      parameterReader as never,
      getBillingPeriodsService as never,
      createRunService as never,
      createBillingPeriodService as never,
      findRunByIdService as never,
      db as never,
      syncQueue as never,
    );
  }

  beforeEach(() => {
    jest.resetAllMocks();
    parameterReader.main.mockResolvedValue(PARAMETERS);
    getBillingPeriodsService.main.mockResolvedValue([]);
    findRunByIdService.main.mockResolvedValue({ id: 'run-new', period: '202607', cycle: 'C01' });
    db.transaction.mockImplementation((callback: (tx: unknown) => unknown) => callback('tx-handle'));
  });

  it('creates the run and the period-registry row in ONE transaction and enqueues the sync job, for a free period', async () => {
    // Mutation this catches: creating the run and the registry row outside a shared transaction —
    // a crash between the two would leave a run with no registry protection, or vice versa.
    await buildHandler().main({ period: '202607', cycle: 'C01', launchedByAccountId: 'account-1' });

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(createRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({ period: '202607', cycle: 'C01', state: BillerBillingRunStateEnum.CREATED }),
      expect.objectContaining({ repositoryOptions: expect.objectContaining({ transaction: 'tx-handle' }) }),
    );
    expect(createBillingPeriodService.main).toHaveBeenCalledWith(
      expect.objectContaining({ period: '202607', billedAt: null }),
      expect.objectContaining({ repositoryOptions: expect.objectContaining({ transaction: 'tx-handle' }) }),
    );
    expect(syncQueue.add).toHaveBeenCalledWith('sync', { runId: expect.any(String) });
  });

  it('refuses a period with a registry row whose billedAt is null — "already in progress" — and creates nothing', async () => {
    getBillingPeriodsService.main.mockResolvedValue([{ period: '202607', billedAt: null }]);

    await expect(
      buildHandler().main({ period: '202607', cycle: 'C01', launchedByAccountId: 'account-1' }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(createRunService.main).not.toHaveBeenCalled();
    expect(syncQueue.add).not.toHaveBeenCalled();
  });

  it('refuses a period with billedAt set — "already billed" — with a DIFFERENT message than the in-progress refusal', async () => {
    // Mutation this catches: collapsing both refusals into the same message — the spec requires
    // the operator to tell "still running" apart from "already billed, delete it first".
    getBillingPeriodsService.main.mockResolvedValue([
      { period: '202607', billedAt: '2026-01-01T00:00:00.000Z' },
    ]);

    let inProgressMessage: string | undefined;
    getBillingPeriodsService.main.mockResolvedValueOnce([{ period: '202607', billedAt: null }]);
    try {
      await buildHandler().main({ period: '202607', cycle: 'C01', launchedByAccountId: 'account-1' });
    } catch (error) {
      inProgressMessage = (error as ConflictException).message;
    }

    getBillingPeriodsService.main.mockResolvedValueOnce([
      { period: '202607', billedAt: '2026-01-01T00:00:00.000Z' },
    ]);
    let billedMessage: string | undefined;
    try {
      await buildHandler().main({ period: '202607', cycle: 'C01', launchedByAccountId: 'account-1' });
    } catch (error) {
      billedMessage = (error as ConflictException).message;
    }

    expect(inProgressMessage).toBeDefined();
    expect(billedMessage).toBeDefined();
    expect(billedMessage).not.toBe(inProgressMessage);
    expect(createRunService.main).not.toHaveBeenCalled();
  });

  it('fails the launch naming the missing key when a runtime parameter is missing, and creates nothing', async () => {
    // Mutation this catches: swallowing the parameter reader's error or defaulting silently — a
    // silent default here is a wrong invoice (design D12).
    parameterReader.main.mockRejectedValue(
      new Error('BillerBillingParameterReaderService: missing runtime parameter "biller.billing.vat.rate".'),
    );

    await expect(
      buildHandler().main({ period: '202607', cycle: 'C01', launchedByAccountId: 'account-1' }),
    ).rejects.toThrow('biller.billing.vat.rate');

    expect(createRunService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('freezes the parameter snapshot onto the run', async () => {
    await buildHandler().main({ period: '202607', cycle: 'C01', launchedByAccountId: 'account-1' });

    expect(createRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({ parameters: PARAMETERS }),
      expect.anything(),
    );
  });
});
