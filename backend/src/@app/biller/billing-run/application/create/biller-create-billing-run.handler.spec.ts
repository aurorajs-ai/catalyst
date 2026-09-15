import { BadRequestException } from '@nestjs/common';

import { BillerBillingRunStateEnum } from '@api/graphql';

import { BillerCreateBillingRunHandler } from './biller-create-billing-run.handler';

describe('BillerCreateBillingRunHandler', () => {
  const createService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerCreateBillingRunHandler {
    return new BillerCreateBillingRunHandler(
      eventEmitter as never,
      createService as never,
      findByIdService as never,
    );
  }

  const RUN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const CYCLE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const ACCOUNT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  beforeEach(() => {
    jest.resetAllMocks();
    findByIdService.main.mockResolvedValue({ id: RUN_ID });
  });

  it('persists and returns the hydrated run for the client-writable payload (just the id)', async () => {
    const result = await buildHandler().main({ id: RUN_ID } as never);

    expect(createService.main).toHaveBeenCalledWith({ id: RUN_ID }, undefined);
    expect(findByIdService.main).toHaveBeenCalledWith(RUN_ID, {}, undefined);
    expect(result).toEqual({ id: RUN_ID });
  });

  // T-86: period, billingCycleId, state, launchedByAccountId, failureReason, startedAt,
  // finishedAt and cancelledAt are engine-only — only internal backend flows (the launch handler,
  // BillerBillingRunRollupService, the cancel handler) ever write them, never this generic create
  // path. `readOnly: true` on the field schema makes `@ApplySchema`'s sanitize step reject the key's
  // mere presence with a 400, before this handler's own body ever runs.
  const READ_ONLY_FIELDS: Record<string, unknown> = {
    period: '202607',
    billingCycleId: CYCLE_ID,
    state: BillerBillingRunStateEnum.CREATED,
    launchedByAccountId: ACCOUNT_ID,
    failureReason: 'boom',
    startedAt: '2026-07-01T00:00:00.000Z',
    finishedAt: '2026-07-01T00:00:00.000Z',
    cancelledAt: '2026-07-01T00:00:00.000Z',
  };

  it.each(Object.entries(READ_ONLY_FIELDS))(
    'rejects %s when present in the create payload, and creates nothing',
    async (field, value) => {
      await expect(
        buildHandler().main({ id: RUN_ID, [field]: value } as never),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(createService.main).not.toHaveBeenCalled();
    },
  );
});
