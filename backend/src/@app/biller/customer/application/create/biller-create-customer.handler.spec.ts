import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { BillerCustomerStatusEnum } from '@api/graphql';

import { BillerCreateCustomerHandler } from './biller-create-customer.handler';

describe('BillerCreateCustomerHandler', () => {
  const createService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const findBillingCycleByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerCreateCustomerHandler {
    return new BillerCreateCustomerHandler(
      eventEmitter as never,
      createService as never,
      findByIdService as never,
      findBillingCycleByIdService as never,
    );
  }

  const CUSTOMER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const CYCLE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

  const payload = {
    id: CUSTOMER_ID,
    code: 'C1',
    name: 'Ada',
    surname: 'Lovelace',
    billingCycleId: CYCLE_ID,
    status: BillerCustomerStatusEnum.ACTIVE,
    isBillingFailureSimulated: false,
  };

  beforeEach(() => {
    jest.resetAllMocks();
    findByIdService.main.mockResolvedValue({ id: CUSTOMER_ID });
  });

  it('refuses a customer that references a billing cycle no cycle row carries, and creates nothing', async () => {
    // Mutation this catches: skipping the existence check — a customer would then reference a
    // cycle id no run's population selects, and would silently stop being invoiced. The id is a
    // well-formed UUID that simply matches no row, so the schema's own format check does not mask
    // what this test is actually exercising.
    findBillingCycleByIdService.main.mockResolvedValue(null);

    await expect(buildHandler().main(payload as never)).rejects.toBeInstanceOf(NotFoundException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('accepts a customer whose billing cycle exists, even when that cycle is inactive', async () => {
    // A cycle can be deactivated while its customers remain — unlike a launch, customer create
    // checks EXISTENCE only, never the active flag.
    findBillingCycleByIdService.main.mockResolvedValue({ id: CYCLE_ID, isActive: false });

    await buildHandler().main(payload as never);

    expect(findBillingCycleByIdService.main).toHaveBeenCalledWith(CYCLE_ID);
    expect(createService.main).toHaveBeenCalled();
  });
});
