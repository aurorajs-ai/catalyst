import { BadRequestException, NotFoundException } from '@nestjs/common';

import { BillerBillingRunStateEnum } from '@api/graphql';

import { BillerUpdateBillingRunByIdHandler } from './biller-update-billing-run-by-id.handler';

describe('BillerUpdateBillingRunByIdHandler', () => {
  const updateByIdService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerUpdateBillingRunByIdHandler {
    return new BillerUpdateBillingRunByIdHandler(
      eventEmitter as never,
      updateByIdService as never,
      findByIdService as never,
    );
  }

  const RUN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const CYCLE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const ACCOUNT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  beforeEach(() => {
    jest.resetAllMocks();
    findByIdService.main.mockResolvedValue({ id: RUN_ID, period: '202607' });
  });

  it('throws NotFoundException when the run does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(buildHandler().main({ id: RUN_ID } as never)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('updates the run when the payload carries only the id (nothing else is client-writable)', async () => {
    await buildHandler().main({ id: RUN_ID } as never);

    expect(updateByIdService.main).toHaveBeenCalledWith({ id: RUN_ID }, undefined, undefined);
  });

  // T-86: same engine-only fields as biller-create-billing-run.handler.spec.ts — readOnly rejects
  // the write on UPDATE too (`operation: 'update'` on this handler's `@ApplySchema` changes nothing
  // for a readOnly key: readOnly rejects unconditionally, on every operation).
  const READ_ONLY_FIELDS: Record<string, unknown> = {
    period: '202608',
    billingCycleId: CYCLE_ID,
    state: BillerBillingRunStateEnum.CANCELLED,
    launchedByAccountId: ACCOUNT_ID,
    failureReason: 'boom',
    startedAt: '2026-07-01T00:00:00.000Z',
    finishedAt: '2026-07-01T00:00:00.000Z',
    cancelledAt: '2026-07-01T00:00:00.000Z',
  };

  it.each(Object.entries(READ_ONLY_FIELDS))(
    'rejects %s when present in the update payload, and updates nothing',
    async (field, value) => {
      await expect(
        buildHandler().main({ id: RUN_ID, [field]: value } as never),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(updateByIdService.main).not.toHaveBeenCalled();
      // The rejection happens in @ApplySchema before the handler's own body runs, so the
      // existence lookup is never reached either.
      expect(findByIdService.main).not.toHaveBeenCalled();
    },
  );
});
