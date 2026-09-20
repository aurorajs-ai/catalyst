import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import {
  ProductionPlanningDeleteProductionOrderPositionEventByIdService,
  ProductionPlanningFindProductionOrderPositionEventByIdService,
  ProductionPlanningGetProductionOrderPositionEventsService,
} from '@app/production-planning/production-order-position-event/index.js';
import {
  ProductionPlanningFindProductionOrderPositionByIdService,
  ProductionPlanningGetProductionOrderPositionsService,
  ProductionPlanningUpdateProductionOrderPositionByIdService,
} from '@app/production-planning/production-order-position/index.js';
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/index.js';
import { ProductionPlanningDeleteProductionOrderPositionEventByIdHandler } from './production-planning-delete-production-order-position-event-by-id.handler.js';

describe('ProductionPlanningDeleteProductionOrderPositionEventByIdHandler', () => {
  let handler: ProductionPlanningDeleteProductionOrderPositionEventByIdHandler;
  const deleteByIdService = { main: vi.fn() };
  const findEventByIdService = { main: vi.fn() };
  const getEventsService = { main: vi.fn() };
  const findPositionByIdService = { main: vi.fn() };
  const getPositionsService = { main: vi.fn() };
  const updatePositionByIdService = { main: vi.fn() };
  const updateHeaderByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent + manual emit read this.eventEmitter

  const EVENT_ID = 'b1e2c3d4-0000-4000-8000-000000000001';
  const POSITION_ID = 'b1e2c3d4-0000-4000-8000-000000000002';
  const HEADER_ID = 'b1e2c3d4-0000-4000-8000-000000000003';

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningDeleteProductionOrderPositionEventByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: ProductionPlanningDeleteProductionOrderPositionEventByIdService,
          useValue: deleteByIdService,
        },
        {
          provide: ProductionPlanningFindProductionOrderPositionEventByIdService,
          useValue: findEventByIdService,
        },
        {
          provide: ProductionPlanningGetProductionOrderPositionEventsService,
          useValue: getEventsService,
        },
        { provide: ProductionPlanningFindProductionOrderPositionByIdService, useValue: findPositionByIdService },
        { provide: ProductionPlanningGetProductionOrderPositionsService, useValue: getPositionsService },
        {
          provide: ProductionPlanningUpdateProductionOrderPositionByIdService,
          useValue: updatePositionByIdService,
        },
        {
          provide: ProductionPlanningUpdateProductionOrderHeaderByIdService,
          useValue: updateHeaderByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningDeleteProductionOrderPositionEventByIdHandler);
  });

  it('throws NotFoundException when the event does not exist', async () => {
    findEventByIdService.main.mockResolvedValue(null);

    await expect(handler.main('missing-id')).rejects.toThrow(NotFoundException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('BR-PROD-HEADER-002 guard: rejects deleting an event that is not IN_PROGRESS', async () => {
    findEventByIdService.main.mockResolvedValue({
      id: EVENT_ID,
      status: 'DONE',
      productionOrderPositionId: POSITION_ID,
    });

    await expect(handler.main(EVENT_ID)).rejects.toThrow(BadRequestException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('deletes without cascading when live events remain on the position', async () => {
    findEventByIdService.main.mockResolvedValue({
      id: EVENT_ID,
      status: 'IN_PROGRESS',
      productionOrderPositionId: POSITION_ID,
    });
    getEventsService.main.mockResolvedValue([{ id: 'other-event' }]);

    const result = await handler.main(EVENT_ID);

    expect(deleteByIdService.main).toHaveBeenCalledWith(EVENT_ID, undefined, undefined);
    expect(getEventsService.main).toHaveBeenCalledWith({
      where: { productionOrderPositionId: { eq: POSITION_ID } },
    });
    expect(updatePositionByIdService.main).not.toHaveBeenCalled();
    expect(updateHeaderByIdService.main).not.toHaveBeenCalled();
    expect(result).toMatchObject({ id: EVENT_ID });
  });

  it('BR-PROD-POSITION-004: last event deleted reverts the position to PENDING and clears startDate', async () => {
    findEventByIdService.main.mockResolvedValue({
      id: EVENT_ID,
      status: 'IN_PROGRESS',
      productionOrderPositionId: POSITION_ID,
    });
    getEventsService.main.mockResolvedValue([]);
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
    });
    getPositionsService.main.mockResolvedValue([{ id: 'sibling', status: 'IN_PROGRESS' }]);

    await handler.main(EVENT_ID);

    expect(updatePositionByIdService.main).toHaveBeenCalledWith(
      { id: POSITION_ID, status: 'PENDING', startDate: null },
      undefined,
      undefined,
    );
    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.productionOrderPosition.updated',
      expect.objectContaining({ payload: POSITION_ID }),
    );
    // A sibling outside PENDING remains → the header is NOT reverted.
    expect(updateHeaderByIdService.main).not.toHaveBeenCalled();
  });

  it('BR-PROD-HEADER-002: header reverts to PENDING and clears startDate when every sibling position is back to PENDING', async () => {
    findEventByIdService.main.mockResolvedValue({
      id: EVENT_ID,
      status: 'IN_PROGRESS',
      productionOrderPositionId: POSITION_ID,
    });
    getEventsService.main.mockResolvedValue([]);
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
    });
    getPositionsService.main.mockResolvedValue([]);

    await handler.main(EVENT_ID);

    expect(getPositionsService.main).toHaveBeenCalledWith({
      where: {
        productionOrderHeaderId: { eq: HEADER_ID },
        status: { ne: 'PENDING' },
      },
    });
    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      { id: HEADER_ID, status: 'PENDING', startDate: null },
      undefined,
      undefined,
    );
  });
});
