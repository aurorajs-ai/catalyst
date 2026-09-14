import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BillerDeleteBillingCycleByIdService, BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle';
import { BillerGetCustomersService } from '@app/biller/customer';
import { BillerGetBillingRunsService } from '@app/biller/billing-run';
import { BillerDeleteBillingCycleByIdHandler } from './biller-delete-billing-cycle-by-id.handler';

describe('BillerDeleteBillingCycleByIdHandler', () => {
  let handler: BillerDeleteBillingCycleByIdHandler;
  const deleteByIdService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const getCustomersService = { main: jest.fn() };
  const getBillingRunsService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const BILLING_CYCLE_ID = 'c1c2c3c4-0000-4000-8000-000000000010';

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerDeleteBillingCycleByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BillerDeleteBillingCycleByIdService, useValue: deleteByIdService },
        { provide: BillerFindBillingCycleByIdService, useValue: findByIdService },
        { provide: BillerGetCustomersService, useValue: getCustomersService },
        { provide: BillerGetBillingRunsService, useValue: getBillingRunsService },
      ],
    }).compile();

    handler = moduleRef.get(BillerDeleteBillingCycleByIdHandler);
  });

  it('throws NotFoundException when the billing cycle does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main('missing-id')).rejects.toThrow(NotFoundException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('deletes a billing cycle referenced by no customer and no run', async () => {
    findByIdService.main.mockResolvedValue({ id: BILLING_CYCLE_ID, code: 'C99' });
    getCustomersService.main.mockResolvedValue([]);
    getBillingRunsService.main.mockResolvedValue([]);

    const result = await handler.main(BILLING_CYCLE_ID);

    expect(getCustomersService.main).toHaveBeenCalledWith({
      where: { billingCycleId: { eq: BILLING_CYCLE_ID } },
    });
    expect(getBillingRunsService.main).toHaveBeenCalledWith({
      where: { billingCycleId: { eq: BILLING_CYCLE_ID } },
    });
    expect(deleteByIdService.main).toHaveBeenCalledWith(BILLING_CYCLE_ID, undefined, undefined);
    expect(result).toMatchObject({ id: BILLING_CYCLE_ID });
  });

  it('refuses to delete a billing cycle referenced by a customer, and leaves it intact', async () => {
    findByIdService.main.mockResolvedValue({ id: BILLING_CYCLE_ID, code: 'C99' });
    getCustomersService.main.mockResolvedValue([{ id: 'customer-1', billingCycleId: BILLING_CYCLE_ID }]);
    getBillingRunsService.main.mockResolvedValue([]);

    await expect(handler.main(BILLING_CYCLE_ID)).rejects.toThrow(ConflictException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('refuses to delete a billing cycle referenced only by a run, and leaves it intact', async () => {
    findByIdService.main.mockResolvedValue({ id: BILLING_CYCLE_ID, code: 'C99' });
    getCustomersService.main.mockResolvedValue([]);
    getBillingRunsService.main.mockResolvedValue([{ id: 'run-1', billingCycleId: BILLING_CYCLE_ID }]);

    await expect(handler.main(BILLING_CYCLE_ID)).rejects.toThrow(ConflictException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });
});
