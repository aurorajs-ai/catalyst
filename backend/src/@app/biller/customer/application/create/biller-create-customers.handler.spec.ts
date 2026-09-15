import { NotFoundException } from '@nestjs/common';

import { BillerCustomerStatusEnum } from '@api/graphql';

import { BillerCreateCustomersHandler } from './biller-create-customers.handler';

describe('BillerCreateCustomersHandler', () => {
  const createService = { main: jest.fn() };
  const getBillingCyclesService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerCreateCustomersHandler {
    return new BillerCreateCustomersHandler(
      eventEmitter as never,
      createService as never,
      getBillingCyclesService as never,
    );
  }

  const CYCLE_A = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const CYCLE_B = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const CUSTOMER_1 = '11111111-1111-4111-8111-111111111111';
  const CUSTOMER_2 = '22222222-2222-4222-8222-222222222222';
  const CUSTOMER_3 = '33333333-3333-4333-8333-333333333333';

  function customer(id: string, billingCycleId: string) {
    return {
      id,
      code: id,
      name: 'Ada',
      surname: 'Lovelace',
      billingCycleId,
      status: BillerCustomerStatusEnum.ACTIVE,
      isBillingFailureSimulated: false,
    };
  }

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('refuses the whole batch when ANY referenced billing cycle does not exist, and creates nothing', async () => {
    // Mutation this catches: skipping the existence check on a bulk create lets a customer
    // reference a dangling cycle id exactly like the single-create path does.
    getBillingCyclesService.main.mockResolvedValue([{ id: CYCLE_A, isActive: true }]);

    await expect(
      buildHandler().main([customer(CUSTOMER_1, CYCLE_A), customer(CUSTOMER_2, CYCLE_B)] as never),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('validates every DISTINCT billing cycle referenced across the batch in one call', async () => {
    getBillingCyclesService.main.mockResolvedValue([
      { id: CYCLE_A, isActive: true },
      { id: CYCLE_B, isActive: false },
    ]);

    await buildHandler().main([
      customer(CUSTOMER_1, CYCLE_A),
      customer(CUSTOMER_2, CYCLE_A),
      customer(CUSTOMER_3, CYCLE_B),
    ] as never);

    expect(getBillingCyclesService.main).toHaveBeenCalledTimes(1);
    expect(getBillingCyclesService.main).toHaveBeenCalledWith({
      where: { id: { in: [CYCLE_A, CYCLE_B] } },
    });
    expect(createService.main).toHaveBeenCalled();
  });
});
