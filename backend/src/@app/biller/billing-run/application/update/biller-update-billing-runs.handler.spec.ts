import { NotFoundException } from '@nestjs/common';

import { BillerUpdateBillingRunsHandler } from './biller-update-billing-runs.handler';

describe('BillerUpdateBillingRunsHandler', () => {
  const updateService = { main: jest.fn() };
  const getService = { main: jest.fn() };
  const findBillingCycleByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerUpdateBillingRunsHandler {
    return new BillerUpdateBillingRunsHandler(
      eventEmitter as never,
      updateService as never,
      getService as never,
      findBillingCycleByIdService as never,
    );
  }

  const CYCLE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

  beforeEach(() => {
    jest.resetAllMocks();
    getService.main.mockResolvedValue([]);
  });

  it('refuses moving the whole matched batch onto a billing cycle no cycle row carries, and updates nothing', async () => {
    // Mutation this catches: skipping the existence check on a bulk update lets an operator move
    // every matched billing run onto a dangling cycle id in one shot.
    findBillingCycleByIdService.main.mockResolvedValue(null);

    await expect(
      buildHandler().main({ billingCycleId: CYCLE_ID } as never, undefined, undefined),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('accepts moving the batch onto a billing cycle that exists, even when that cycle is inactive', async () => {
    findBillingCycleByIdService.main.mockResolvedValue({ id: CYCLE_ID, isActive: false });

    await buildHandler().main({ billingCycleId: CYCLE_ID } as never, undefined, undefined);

    expect(findBillingCycleByIdService.main).toHaveBeenCalledWith(CYCLE_ID);
    expect(updateService.main).toHaveBeenCalled();
  });

  it('does not check the billing cycle at all when the update leaves it untouched', async () => {
    await buildHandler().main({ failureReason: 'boom' } as never, undefined, undefined);

    expect(findBillingCycleByIdService.main).not.toHaveBeenCalled();
    expect(updateService.main).toHaveBeenCalled();
  });
});
