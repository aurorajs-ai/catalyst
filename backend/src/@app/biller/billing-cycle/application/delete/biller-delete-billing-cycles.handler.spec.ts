import { BadRequestException, ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BillerDeleteBillingCyclesService, BillerGetBillingCyclesService } from '@app/biller/billing-cycle';
import { BillerGetCustomersService } from '@app/biller/customer';
import { BillerGetBillingRunsService } from '@app/biller/billing-run';
import { BillerDeleteBillingCyclesHandler } from './biller-delete-billing-cycles.handler';

describe('BillerDeleteBillingCyclesHandler', () => {
  let handler: BillerDeleteBillingCyclesHandler;
  const deleteService = { main: jest.fn() };
  const getService = { main: jest.fn() };
  const getCustomersService = { main: jest.fn() };
  const getBillingRunsService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const BILLING_CYCLE_ID_1 = 'c1c2c3c4-0000-4000-8000-000000000010';
  const BILLING_CYCLE_ID_2 = 'c1c2c3c4-0000-4000-8000-000000000011';

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerDeleteBillingCyclesHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BillerDeleteBillingCyclesService, useValue: deleteService },
        { provide: BillerGetBillingCyclesService, useValue: getService },
        { provide: BillerGetCustomersService, useValue: getCustomersService },
        { provide: BillerGetBillingRunsService, useValue: getBillingRunsService },
      ],
    }).compile();

    handler = moduleRef.get(BillerDeleteBillingCyclesHandler);
  });

  it('deletes billing cycles referenced by no customer and no run', async () => {
    getService.main.mockResolvedValue([
      { id: BILLING_CYCLE_ID_1, code: 'C99' },
      { id: BILLING_CYCLE_ID_2, code: 'C98' },
    ]);
    getCustomersService.main.mockResolvedValue([]);
    getBillingRunsService.main.mockResolvedValue([]);

    const result = await handler.main();

    expect(getCustomersService.main).toHaveBeenCalledWith({
      where: { billingCycleId: { in: [BILLING_CYCLE_ID_1, BILLING_CYCLE_ID_2] } },
    });
    expect(getBillingRunsService.main).toHaveBeenCalledWith({
      where: { billingCycleId: { in: [BILLING_CYCLE_ID_1, BILLING_CYCLE_ID_2] } },
    });
    expect(deleteService.main).toHaveBeenCalledWith(undefined, undefined, undefined);
    expect(result).toHaveLength(2);
  });

  it('refuses the whole batch when one matched cycle is still referenced by a customer', async () => {
    getService.main.mockResolvedValue([
      { id: BILLING_CYCLE_ID_1, code: 'C99' },
      { id: BILLING_CYCLE_ID_2, code: 'C98' },
    ]);
    getCustomersService.main.mockResolvedValue([
      { id: 'customer-1', billingCycleId: BILLING_CYCLE_ID_1 },
    ]);
    getBillingRunsService.main.mockResolvedValue([]);

    await expect(handler.main()).rejects.toThrow(ConflictException);
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('refuses the whole batch when one matched cycle is still referenced only by a run', async () => {
    getService.main.mockResolvedValue([{ id: BILLING_CYCLE_ID_1, code: 'C99' }]);
    getCustomersService.main.mockResolvedValue([]);
    getBillingRunsService.main.mockResolvedValue([
      { id: 'run-1', billingCycleId: BILLING_CYCLE_ID_1 },
    ]);

    await expect(handler.main()).rejects.toThrow(ConflictException);
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('rejects a queryStatement carrying limit instead of running a partially guarded delete', async () => {
    const queryStatement = { where: { code: { iLike: 'C%' } }, limit: 1 };

    await expect(handler.main(queryStatement)).rejects.toThrow(BadRequestException);
    expect(getService.main).not.toHaveBeenCalled();
    expect(getCustomersService.main).not.toHaveBeenCalled();
    expect(getBillingRunsService.main).not.toHaveBeenCalled();
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('rejects a queryStatement carrying offset for the same reason as limit', async () => {
    const queryStatement = { where: { code: { iLike: 'C%' } }, offset: 5 };

    await expect(handler.main(queryStatement)).rejects.toThrow(BadRequestException);
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('rejects a queryStatement carrying aggregation, which strips the ids the reference guards need', async () => {
    const queryStatement = {
      where: { code: { iLike: 'C%' } },
      aggregation: { fields: [{ fn: 'count' as const, field: 'id' }] },
    };

    await expect(handler.main(queryStatement)).rejects.toThrow(BadRequestException);
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('rejects a constraint carrying limit — constraint is merged into the same statement as queryStatement', async () => {
    const constraint = { limit: 1 };

    await expect(handler.main(undefined, constraint)).rejects.toThrow(BadRequestException);
    expect(getService.main).not.toHaveBeenCalled();
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('rejects a constraint carrying offset for the same reason as limit', async () => {
    const constraint = { offset: 10 };

    await expect(handler.main(undefined, constraint)).rejects.toThrow(BadRequestException);
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('rejects a constraint carrying aggregation for the same reason as queryStatement', async () => {
    const constraint = { aggregation: { fields: [{ fn: 'count' as const, field: 'id' }] } };

    await expect(handler.main(undefined, constraint)).rejects.toThrow(BadRequestException);
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('skips both reference checks when no cycle matches the query', async () => {
    getService.main.mockResolvedValue([]);

    const result = await handler.main();

    expect(getCustomersService.main).not.toHaveBeenCalled();
    expect(getBillingRunsService.main).not.toHaveBeenCalled();
    expect(deleteService.main).toHaveBeenCalledWith(undefined, undefined, undefined);
    expect(result).toEqual([]);
  });
});
