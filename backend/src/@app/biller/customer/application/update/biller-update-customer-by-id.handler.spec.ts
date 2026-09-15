import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { BillerUpdateCustomerByIdHandler } from './biller-update-customer-by-id.handler';

describe('BillerUpdateCustomerByIdHandler', () => {
  const updateByIdService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const findBillingCycleByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerUpdateCustomerByIdHandler {
    return new BillerUpdateCustomerByIdHandler(
      eventEmitter as never,
      updateByIdService as never,
      findByIdService as never,
      findBillingCycleByIdService as never,
    );
  }

  const CUSTOMER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const OLD_CYCLE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const NEW_CYCLE_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  beforeEach(() => {
    jest.resetAllMocks();
    findByIdService.main.mockResolvedValue({
      id: CUSTOMER_ID,
      code: 'C1',
      name: 'Ada',
      surname: 'Lovelace',
      billingCycleId: OLD_CYCLE_ID,
    });
  });

  it('refuses moving a customer to a billing cycle no cycle row carries, and updates nothing', async () => {
    // Mutation this catches: skipping the existence check on update lets an operator move a
    // customer onto a dangling cycle id — the customer then silently stops being invoiced. The id
    // is a well-formed UUID that simply matches no row.
    findBillingCycleByIdService.main.mockResolvedValue(null);

    await expect(
      buildHandler().main({ id: CUSTOMER_ID, billingCycleId: NEW_CYCLE_ID } as never),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('accepts moving a customer to a billing cycle that exists, even when that cycle is inactive', async () => {
    findBillingCycleByIdService.main.mockResolvedValue({ id: NEW_CYCLE_ID, isActive: false });

    await buildHandler().main({ id: CUSTOMER_ID, billingCycleId: NEW_CYCLE_ID } as never);

    expect(findBillingCycleByIdService.main).toHaveBeenCalledWith(NEW_CYCLE_ID);
    expect(updateByIdService.main).toHaveBeenCalled();
  });

  it('does not check the billing cycle at all when the update leaves it untouched', async () => {
    await buildHandler().main({ id: CUSTOMER_ID, name: 'Ada Augusta' } as never);

    expect(findBillingCycleByIdService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalled();
  });
});
