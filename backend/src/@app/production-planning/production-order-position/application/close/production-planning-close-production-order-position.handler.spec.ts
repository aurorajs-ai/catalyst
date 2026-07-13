import { NotFoundException, BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import {
  ProductionPlanningFindProductionOrderPositionByIdService,
  ProductionPlanningGetProductionOrderPositionsService,
  ProductionPlanningUpdateProductionOrderPositionByIdService,
} from '@app/production-planning/production-order-position';
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header';
import { ProductionPlanningCloseProductionOrderPositionHandler } from './production-planning-close-production-order-position.handler';

describe('ProductionPlanningCloseProductionOrderPositionHandler', () => {
  let handler: ProductionPlanningCloseProductionOrderPositionHandler;
  const findPositionByIdService = { main: jest.fn() };
  const getPositionsService = { main: jest.fn() };
  const updatePositionByIdService = { main: jest.fn() };
  const updateHeaderByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningCloseProductionOrderPositionHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: ProductionPlanningFindProductionOrderPositionByIdService,
          useValue: findPositionByIdService,
        },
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

    handler = moduleRef.get(ProductionPlanningCloseProductionOrderPositionHandler);
  });

  it('BR-PROD-POSITION-005: throws NotFoundException when the position does not exist', async () => {
    findPositionByIdService.main.mockResolvedValue(null);

    await expect(handler.main('missing-id')).rejects.toThrow(NotFoundException);
    expect(updatePositionByIdService.main).not.toHaveBeenCalled();
  });

  it('BR-PROD-POSITION-005: rejects closing a position that is not ON_HOLD', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      status: 'IN_PROGRESS',
      productionOrderHeaderId: 'header-1',
    });

    await expect(handler.main('pos-1')).rejects.toThrow(BadRequestException);
    expect(updatePositionByIdService.main).not.toHaveBeenCalled();
  });

  it('closes the position (ON_HOLD -> DONE + endDate) without cascading when active siblings remain', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      status: 'ON_HOLD',
      productionOrderHeaderId: 'header-1',
    });
    getPositionsService.main.mockResolvedValue([{ id: 'pos-2', status: 'IN_PROGRESS' }]);

    const result = await handler.main('pos-1');

    expect(updatePositionByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'pos-1', status: 'DONE' }),
      undefined,
      undefined,
    );
    expect(getPositionsService.main).toHaveBeenCalledWith({
      where: {
        productionOrderHeaderId: { eq: 'header-1' },
        id: { ne: 'pos-1' },
        status: { in: ['PENDING', 'IN_PROGRESS', 'ON_HOLD'] },
      },
    });
    expect(updateHeaderByIdService.main).not.toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it('emits productionPlanning.productionOrderPosition.updated with the position id (D7 live push)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      status: 'ON_HOLD',
      productionOrderHeaderId: 'header-1',
    });
    getPositionsService.main.mockResolvedValue([]);

    await handler.main('pos-1');

    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.productionOrderPosition.updated',
      expect.objectContaining({ payload: 'pos-1' }),
    );
  });

  it('BR-PROD-HEADER-005: cascades to header DONE + endDate when no active sibling remains', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      status: 'ON_HOLD',
      productionOrderHeaderId: 'header-1',
    });
    getPositionsService.main.mockResolvedValue([]);

    await handler.main('pos-1');

    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'header-1', status: 'DONE' }),
      undefined,
      undefined,
    );
  });
});
