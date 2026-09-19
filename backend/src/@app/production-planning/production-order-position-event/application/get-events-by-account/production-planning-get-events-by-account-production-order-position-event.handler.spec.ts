import { Test } from '@nestjs/testing';
import { ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler } from './production-planning-get-events-by-account-production-order-position-event.handler.js';
import { ProductionPlanningGetProductionOrderPositionEventsService } from '../get/production-planning-get-production-order-position-events.service.js';

describe('ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler', () => {
  let handler: ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler;
  const getEventsService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler,
        { provide: ProductionPlanningGetProductionOrderPositionEventsService, useValue: getEventsService },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler);
  });

  it('delegates to the standard get service, adding an accountId filter with no other constraint', async () => {
    getEventsService.main.mockResolvedValue([{ id: 'event-1' }]);

    const result = await handler.main('account-1', { limit: 10 }, undefined, { timezone: 'UTC' });

    expect(getEventsService.main).toHaveBeenCalledWith(
      { limit: 10 },
      { where: { accountId: { eq: 'account-1' } } },
      { timezone: 'UTC' },
    );
    expect(result).toEqual([{ id: 'event-1' }]);
  });

  it('ANDs the accountId filter with an existing constraint instead of replacing it', async () => {
    getEventsService.main.mockResolvedValue([]);

    await handler.main(
      'account-1',
      undefined,
      { where: { status: { eq: 'DONE' } } },
      undefined,
    );

    expect(getEventsService.main).toHaveBeenCalledWith(
      undefined,
      { where: { and: [{ status: { eq: 'DONE' } }, { accountId: { eq: 'account-1' } }] } },
      undefined,
    );
  });
});
