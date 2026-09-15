import { NotFoundException } from '@nestjs/common';

import { BillerBillingRunStateEnum } from '@api/graphql';

import { BillerCreateBillingRunHandler } from './biller-create-billing-run.handler';

describe('BillerCreateBillingRunHandler', () => {
  const createService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const findBillingCycleByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerCreateBillingRunHandler {
    return new BillerCreateBillingRunHandler(
      eventEmitter as never,
      createService as never,
      findByIdService as never,
      findBillingCycleByIdService as never,
    );
  }

  const RUN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const CYCLE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const ACCOUNT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  const payload = {
    id: RUN_ID,
    period: '202607',
    billingCycleId: CYCLE_ID,
    state: BillerBillingRunStateEnum.CREATED,
    launchedByAccountId: ACCOUNT_ID,
  };

  beforeEach(() => {
    jest.resetAllMocks();
    findByIdService.main.mockResolvedValue({ id: RUN_ID });
  });

  it('refuses a billing run that references a billing cycle no cycle row carries, and creates nothing', async () => {
    // Mutation this catches: skipping the existence check lets this CRUD path create a run bound
    // to a dangling cycle id, unlike the launch flow which already guards it.
    findBillingCycleByIdService.main.mockResolvedValue(null);

    await expect(buildHandler().main(payload as never)).rejects.toBeInstanceOf(NotFoundException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('accepts a billing run whose billing cycle exists, even when that cycle is inactive', async () => {
    findBillingCycleByIdService.main.mockResolvedValue({ id: CYCLE_ID, isActive: false });

    await buildHandler().main(payload as never);

    expect(findBillingCycleByIdService.main).toHaveBeenCalledWith(CYCLE_ID);
    expect(createService.main).toHaveBeenCalled();
  });
});
