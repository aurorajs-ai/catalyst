import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/index.js';
import {
  ProductionPlanningFindProductionOrderPositionByIdService,
  ProductionPlanningGetProductionOrderPositionsService,
  ProductionPlanningUpdateProductionOrderPositionByIdService,
} from '@app/production-planning/production-order-position/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ProductionPlanningCloseProductionOrderPositionHandler } from './production-planning-close-production-order-position.handler.js';

describe('ProductionPlanningCloseProductionOrderPositionHandler', () => {
  let handler: ProductionPlanningCloseProductionOrderPositionHandler;
  const findPositionByIdService = { main: vi.fn() };
  const getPositionsService = { main: vi.fn() };
  const updatePositionByIdService = { main: vi.fn() };
  const updateHeaderByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningCloseProductionOrderPositionHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: ProductionPlanningFindProductionOrderPositionByIdService,
          useValue: findPositionByIdService,
        },
        {
          provide: ProductionPlanningGetProductionOrderPositionsService,
          useValue: getPositionsService,
        },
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

  it('emits productionPlanning.productionOrderPosition.updated AFTER the header DONE update, so the live-push refresh re-query never reads a stale header (D4)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      status: 'ON_HOLD',
      productionOrderHeaderId: 'header-1',
    });
    getPositionsService.main.mockResolvedValue([]);

    await handler.main('pos-1');

    expect(updateHeaderByIdService.main).toHaveBeenCalled();
    expect(eventEmitter.emit).toHaveBeenCalled();
    const headerUpdateOrder = updateHeaderByIdService.main.mock.invocationCallOrder[0];
    const emitOrder = eventEmitter.emit.mock.invocationCallOrder[0];
    expect(headerUpdateOrder).toBeLessThan(emitOrder);
  });

  it('with active siblings: exactly one emit after the sibling query and no header update (D4)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      status: 'ON_HOLD',
      productionOrderHeaderId: 'header-1',
    });
    getPositionsService.main.mockResolvedValue([{ id: 'pos-2', status: 'IN_PROGRESS' }]);

    await handler.main('pos-1');

    expect(updateHeaderByIdService.main).not.toHaveBeenCalled();
    expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
    expect(getPositionsService.main).toHaveBeenCalled();
    const siblingsQueryOrder = getPositionsService.main.mock.invocationCallOrder[0];
    const emitOrder = eventEmitter.emit.mock.invocationCallOrder[0];
    expect(siblingsQueryOrder).toBeLessThan(emitOrder);
  });

  it('still emits once when the header DONE cascade rejects (the position change already persisted), propagating the failure (D4)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      status: 'ON_HOLD',
      productionOrderHeaderId: 'header-1',
    });
    getPositionsService.main.mockResolvedValue([]);
    updateHeaderByIdService.main.mockRejectedValueOnce(new Error('header update failed'));

    await expect(handler.main('pos-1')).rejects.toThrow('header update failed');

    expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.productionOrderPosition.updated',
      expect.objectContaining({ payload: 'pos-1' }),
    );
  });
});
