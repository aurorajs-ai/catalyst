import { NotFoundException } from '@nestjs/common';

import { BillerUpdateBillingRunByIdHandler } from './biller-update-billing-run-by-id.handler';

describe('BillerUpdateBillingRunByIdHandler', () => {
  const updateByIdService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const findBillingCycleByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerUpdateBillingRunByIdHandler {
    return new BillerUpdateBillingRunByIdHandler(
      eventEmitter as never,
      updateByIdService as never,
      findByIdService as never,
      findBillingCycleByIdService as never,
    );
  }

  const RUN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const OLD_CYCLE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const NEW_CYCLE_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  beforeEach(() => {
    jest.resetAllMocks();
    findByIdService.main.mockResolvedValue({
      id: RUN_ID,
      period: '202607',
      billingCycleId: OLD_CYCLE_ID,
    });
  });

  it('refuses moving a billing run to a billing cycle no cycle row carries, and updates nothing', async () => {
    // Mutation this catches: skipping the existence check lets this CRUD path move a run onto a
    // dangling cycle id, unlike the launch flow which already guards it.
    findBillingCycleByIdService.main.mockResolvedValue(null);

    await expect(
      buildHandler().main({ id: RUN_ID, billingCycleId: NEW_CYCLE_ID } as never),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('accepts moving a billing run to a billing cycle that exists, even when that cycle is inactive', async () => {
    findBillingCycleByIdService.main.mockResolvedValue({ id: NEW_CYCLE_ID, isActive: false });

    await buildHandler().main({ id: RUN_ID, billingCycleId: NEW_CYCLE_ID } as never);

    expect(findBillingCycleByIdService.main).toHaveBeenCalledWith(NEW_CYCLE_ID);
    expect(updateByIdService.main).toHaveBeenCalled();
  });

  it('does not check the billing cycle at all when the update leaves it untouched', async () => {
    await buildHandler().main({ id: RUN_ID, failureReason: 'boom' } as never);

    expect(findBillingCycleByIdService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalled();
  });
});
