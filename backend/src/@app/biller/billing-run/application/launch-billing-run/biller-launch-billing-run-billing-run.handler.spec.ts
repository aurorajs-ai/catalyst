import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';

import { BillerBillingRunStateEnum } from '@api/graphql';

import { BillerLaunchBillingRunBillingRunHandler } from './biller-launch-billing-run-billing-run.handler';

interface FixtureRun {
  id: string;
  billingCycleId: string;
  reservedPeriod: string | null;
  state: BillerBillingRunStateEnum;
}

/** Simulates the composite-index-backed lookup: filters the fixture by every `where.and` clause,
 * the same shape the handler builds — a mock returning a fixed value regardless of the query
 * could not tell a correct filter from a broken one. */
function fakeGetBillingRunsService(runs: FixtureRun[]) {
  return jest.fn(
    async (queryStatement: { where: { and: Array<Record<string, { eq: unknown }>> } }) => {
      const conditions = queryStatement.where.and;
      return runs.filter((run) =>
        conditions.every((condition) => {
          const [field] = Object.keys(condition);
          return (run as unknown as Record<string, unknown>)[field] === condition[field].eq;
        }),
      );
    },
  );
}

describe('BillerLaunchBillingRunBillingRunHandler', () => {
  const parameterReader = { main: jest.fn() };
  const getBillingRunsService = { main: jest.fn() };
  const createRunService = { main: jest.fn() };
  const findRunByIdService = { main: jest.fn() };
  const findBillingCycleByIdService = { main: jest.fn() };
  const syncQueue = { add: jest.fn() };
  const db = {
    transaction: jest.fn((callback: (tx: unknown) => unknown) => callback('tx-handle')),
  };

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
      getBillingRunsService as never,
      createRunService as never,
      findRunByIdService as never,
      findBillingCycleByIdService as never,
      db as never,
      syncQueue as never,
    );
  }

  beforeEach(() => {
    jest.resetAllMocks();
    parameterReader.main.mockResolvedValue(PARAMETERS);
    getBillingRunsService.main.mockImplementation(fakeGetBillingRunsService([]));
    findBillingCycleByIdService.main.mockResolvedValue({
      id: 'cycle-1',
      code: 'C01',
      isActive: true,
    });
    findRunByIdService.main.mockResolvedValue({
      id: 'run-new',
      period: '202607',
      billingCycleId: 'cycle-1',
    });
    db.transaction.mockImplementation((callback: (tx: unknown) => unknown) =>
      callback('tx-handle'),
    );
  });

  it('refuses a launch against a cycle no cycle row carries, and creates nothing', async () => {
    findBillingCycleByIdService.main.mockResolvedValue(null);

    await expect(
      buildHandler().main({
        period: '202607',
        cycle: 'unknown-cycle',
        launchedByAccountId: 'account-1',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(getBillingRunsService.main).not.toHaveBeenCalled();
    expect(createRunService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
    expect(syncQueue.add).not.toHaveBeenCalled();
  });

  it('refuses a launch against a cycle whose active flag is off, and creates nothing', async () => {
    findBillingCycleByIdService.main.mockResolvedValue({
      id: 'cycle-1',
      code: 'C01',
      isActive: false,
    });

    await expect(
      buildHandler().main({ period: '202607', cycle: 'cycle-1', launchedByAccountId: 'account-1' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(getBillingRunsService.main).not.toHaveBeenCalled();
    expect(createRunService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
    expect(syncQueue.add).not.toHaveBeenCalled();
  });

  it('proceeds and takes the reservation when the cycle is active', async () => {
    await buildHandler().main({
      period: '202607',
      cycle: 'cycle-1',
      launchedByAccountId: 'account-1',
    });

    expect(findBillingCycleByIdService.main).toHaveBeenCalledWith('cycle-1');
    expect(createRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({ billingCycleId: 'cycle-1', reservedPeriod: '202607' }),
      expect.anything(),
    );
    expect(syncQueue.add).toHaveBeenCalled();
  });

  it('creates the run and writes reservedPeriod in ONE transaction and enqueues the sync job, for a free pair', async () => {
    // Mutation this catches: creating the run without writing reservedPeriod in the same
    // transaction — a crash between the two would leave a run with no reservation, or vice versa.
    await buildHandler().main({
      period: '202607',
      cycle: 'cycle-1',
      launchedByAccountId: 'account-1',
    });

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(createRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        period: '202607',
        billingCycleId: 'cycle-1',
        reservedPeriod: '202607',
        state: BillerBillingRunStateEnum.CREATED,
      }),
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction: 'tx-handle' }),
      }),
    );
    expect(syncQueue.add).toHaveBeenCalledWith('sync', { runId: expect.any(String) });
  });

  it('refuses the same pair while the reserving run is in a non-terminal state, and creates nothing', async () => {
    getBillingRunsService.main.mockImplementation(
      fakeGetBillingRunsService([
        {
          id: 'run-existing',
          billingCycleId: 'cycle-1',
          reservedPeriod: '202607',
          state: BillerBillingRunStateEnum.IN_PROGRESS,
        },
      ]),
    );

    await expect(
      buildHandler().main({ period: '202607', cycle: 'cycle-1', launchedByAccountId: 'account-1' }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(createRunService.main).not.toHaveBeenCalled();
    expect(syncQueue.add).not.toHaveBeenCalled();
  });

  it('refuses the same pair when the reserving run reached COMPLETED, with a DIFFERENT message than the in-progress refusal', async () => {
    // Mutation this catches: collapsing both refusals into the same message — the spec requires
    // the operator to tell "still running" apart from "already billed, delete it first".
    getBillingRunsService.main.mockImplementation(
      fakeGetBillingRunsService([
        {
          id: 'run-existing',
          billingCycleId: 'cycle-1',
          reservedPeriod: '202607',
          state: BillerBillingRunStateEnum.VALIDATING,
        },
      ]),
    );
    let inProgressMessage: string | undefined;
    try {
      await buildHandler().main({
        period: '202607',
        cycle: 'cycle-1',
        launchedByAccountId: 'account-1',
      });
    } catch (error) {
      inProgressMessage = (error as ConflictException).message;
    }

    getBillingRunsService.main.mockImplementation(
      fakeGetBillingRunsService([
        {
          id: 'run-existing',
          billingCycleId: 'cycle-1',
          reservedPeriod: '202607',
          state: BillerBillingRunStateEnum.COMPLETED,
        },
      ]),
    );
    let billedMessage: string | undefined;
    try {
      await buildHandler().main({
        period: '202607',
        cycle: 'cycle-1',
        launchedByAccountId: 'account-1',
      });
    } catch (error) {
      billedMessage = (error as ConflictException).message;
    }

    expect(inProgressMessage).toBeDefined();
    expect(billedMessage).toBeDefined();
    expect(billedMessage).not.toBe(inProgressMessage);
    expect(createRunService.main).not.toHaveBeenCalled();
  });

  it('refuses the same pair when the reserving run reached COMPLETED_WITH_ERRORS too, for the same reason as COMPLETED', async () => {
    getBillingRunsService.main.mockImplementation(
      fakeGetBillingRunsService([
        {
          id: 'run-existing',
          billingCycleId: 'cycle-1',
          reservedPeriod: '202607',
          state: BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS,
        },
      ]),
    );

    await expect(
      buildHandler().main({ period: '202607', cycle: 'cycle-1', launchedByAccountId: 'account-1' }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(createRunService.main).not.toHaveBeenCalled();
  });

  it('accepts a sibling cycle of the same period while the first cycle is still in progress', async () => {
    // Mutation this catches: filtering the reservation lookup by period alone (dropping the
    // billingCycleId clause) — that would still find the C01 run and wrongly refuse C02.
    getBillingRunsService.main.mockImplementation(
      fakeGetBillingRunsService([
        {
          id: 'run-c01',
          billingCycleId: 'cycle-1',
          reservedPeriod: '202607',
          state: BillerBillingRunStateEnum.IN_PROGRESS,
        },
      ]),
    );

    await buildHandler().main({
      period: '202607',
      cycle: 'cycle-2',
      launchedByAccountId: 'account-1',
    });

    expect(createRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({ period: '202607', billingCycleId: 'cycle-2' }),
      expect.anything(),
    );
  });

  it('accepts a sibling cycle of the same period even after the first cycle is already billed', async () => {
    // The "already billed" refusal is scoped to the pair, not to the period: a COMPLETED run for
    // cycle-1 must not block cycle-2's launch of the very same period.
    getBillingRunsService.main.mockImplementation(
      fakeGetBillingRunsService([
        {
          id: 'run-c01',
          billingCycleId: 'cycle-1',
          reservedPeriod: '202607',
          state: BillerBillingRunStateEnum.COMPLETED,
        },
      ]),
    );

    await buildHandler().main({
      period: '202607',
      cycle: 'cycle-2',
      launchedByAccountId: 'account-1',
    });

    expect(createRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({ period: '202607', billingCycleId: 'cycle-2' }),
      expect.anything(),
    );
  });

  it('accepts a released pair again once the prior run no longer holds the reservation', async () => {
    // A failed/cancelled run has emptied its own reservedPeriod, so it never matches this lookup
    // regardless of its (now stale) period value — nothing to filter out here on purpose.
    getBillingRunsService.main.mockImplementation(
      fakeGetBillingRunsService([
        {
          id: 'run-failed',
          billingCycleId: 'cycle-1',
          reservedPeriod: null,
          state: BillerBillingRunStateEnum.FAILED,
        },
      ]),
    );

    await buildHandler().main({
      period: '202607',
      cycle: 'cycle-1',
      launchedByAccountId: 'account-1',
    });

    expect(createRunService.main).toHaveBeenCalled();
  });

  it('fails the launch naming the missing key when a runtime parameter is missing, and creates nothing', async () => {
    // Mutation this catches: swallowing the parameter reader's error or defaulting silently — a
    // silent default here is a wrong invoice (design D12).
    parameterReader.main.mockRejectedValue(
      new Error(
        'BillerBillingParameterReaderService: missing runtime parameter "biller.billing.vat.rate".',
      ),
    );

    await expect(
      buildHandler().main({ period: '202607', cycle: 'cycle-1', launchedByAccountId: 'account-1' }),
    ).rejects.toThrow('biller.billing.vat.rate');

    expect(createRunService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('freezes the parameter snapshot onto the run', async () => {
    await buildHandler().main({
      period: '202607',
      cycle: 'cycle-1',
      launchedByAccountId: 'account-1',
    });

    expect(createRunService.main).toHaveBeenCalledWith(
      expect.objectContaining({ parameters: PARAMETERS }),
      expect.anything(),
    );
  });

  it('turns a unique-violation on the reservation index into the same in-progress conflict as the read-based refusal', async () => {
    // Two simultaneous launches of the same free pair both pass the read-based lookup above, so
    // the loser's INSERT is the only thing left to catch the race — the database, not application
    // code, is what actually enforces "one reservation at a time" here.
    const uniqueViolation = Object.assign(new Error('duplicate key value'), {
      cause: {
        code: '23505',
        constraint: 'biller_billing_run_reserved_period_billing_cycle_id',
      },
    });
    createRunService.main.mockRejectedValue(uniqueViolation);

    await expect(
      buildHandler().main({ period: '202607', cycle: 'cycle-1', launchedByAccountId: 'account-1' }),
    ).rejects.toBeInstanceOf(ConflictException);

    let message: string | undefined;
    try {
      await buildHandler().main({
        period: '202607',
        cycle: 'cycle-1',
        launchedByAccountId: 'account-1',
      });
    } catch (error) {
      message = (error as ConflictException).message;
    }
    expect(message).toBe(
      `A billing run is already in progress for period "202607" and cycle "cycle-1".`,
    );
    expect(syncQueue.add).not.toHaveBeenCalled();
  });

  it('propagates any other transaction failure unchanged', async () => {
    // Mutation this catches: catching every error and turning it into a conflict, which would
    // hide a real infrastructure failure behind a misleading "already in progress" message.
    createRunService.main.mockRejectedValue(new Error('connection terminated'));

    await expect(
      buildHandler().main({ period: '202607', cycle: 'cycle-1', launchedByAccountId: 'account-1' }),
    ).rejects.toThrow('connection terminated');
  });
});
