import { NotFoundException } from '@nestjs/common';

import { BillerBillingRunStateEnum } from '@api/graphql';

import { BillerCreateBillingRunsHandler } from './biller-create-billing-runs.handler';

describe('BillerCreateBillingRunsHandler', () => {
  const createService = { main: jest.fn() };
  const getBillingCyclesService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  function buildHandler(): BillerCreateBillingRunsHandler {
    return new BillerCreateBillingRunsHandler(
      eventEmitter as never,
      createService as never,
      getBillingCyclesService as never,
    );
  }

  const CYCLE_A = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const CYCLE_B = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const RUN_1 = '11111111-1111-4111-8111-111111111111';
  const RUN_2 = '22222222-2222-4222-8222-222222222222';
  const ACCOUNT_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

  function run(id: string, billingCycleId: string) {
    return {
      id,
      period: '202607',
      billingCycleId,
      state: BillerBillingRunStateEnum.CREATED,
      launchedByAccountId: ACCOUNT_ID,
    };
  }

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('refuses the whole batch when ANY referenced billing cycle does not exist, and creates nothing', async () => {
    // Mutation this catches: skipping the existence check on the bulk create path lets a run
    // reference a dangling cycle id, unlike the single-create path and the launch flow.
    getBillingCyclesService.main.mockResolvedValue([{ id: CYCLE_A, isActive: true }]);

    await expect(
      buildHandler().main([run(RUN_1, CYCLE_A), run(RUN_2, CYCLE_B)] as never),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('validates every DISTINCT billing cycle referenced across the batch in one call', async () => {
    getBillingCyclesService.main.mockResolvedValue([
      { id: CYCLE_A, isActive: true },
      { id: CYCLE_B, isActive: false },
    ]);

    await buildHandler().main([run(RUN_1, CYCLE_A), run(RUN_2, CYCLE_A)] as never);

    expect(getBillingCyclesService.main).toHaveBeenCalledTimes(1);
    expect(getBillingCyclesService.main).toHaveBeenCalledWith({
      where: { id: { in: [CYCLE_A] } },
    });
    expect(createService.main).toHaveBeenCalled();
  });
});
