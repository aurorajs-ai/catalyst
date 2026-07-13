import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import {
  ProductionPlanningFindProductionOrderPositionEventByIdService,
  ProductionPlanningUpdateProductionOrderPositionEventByIdService,
} from '@app/production-planning/production-order-position-event';
import {
  ProductionPlanningFindProductionOrderPositionByIdService,
  ProductionPlanningGetProductionOrderPositionsService,
  ProductionPlanningUpdateProductionOrderPositionByIdService,
} from '@app/production-planning/production-order-position';
import {
  ProductionPlanningFindProductionOrderHeaderByIdService,
  ProductionPlanningUpdateProductionOrderHeaderByIdService,
} from '@app/production-planning/production-order-header';
import { ProductionPlanningFinishProductionProductionOrderPositionEventHandler } from './production-planning-finish-production-production-order-position-event.handler';

describe('ProductionPlanningFinishProductionProductionOrderPositionEventHandler', () => {
  let handler: ProductionPlanningFinishProductionProductionOrderPositionEventHandler;
  const findEventByIdService = { main: jest.fn() };
  const updateEventByIdService = { main: jest.fn() };
  const findPositionByIdService = { main: jest.fn() };
  const getPositionsService = { main: jest.fn() };
  const updatePositionByIdService = { main: jest.fn() };
  const findHeaderByIdService = { main: jest.fn() };
  const updateHeaderByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() }; // MANDATORY — manual emit reads this.eventEmitter

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date('2026-07-12T10:30:00.000Z'));

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningFinishProductionProductionOrderPositionEventHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ProductionPlanningFindProductionOrderPositionEventByIdService, useValue: findEventByIdService },
        {
          provide: ProductionPlanningUpdateProductionOrderPositionEventByIdService,
          useValue: updateEventByIdService,
        },
        { provide: ProductionPlanningFindProductionOrderPositionByIdService, useValue: findPositionByIdService },
        { provide: ProductionPlanningGetProductionOrderPositionsService, useValue: getPositionsService },
        {
          provide: ProductionPlanningUpdateProductionOrderPositionByIdService,
          useValue: updatePositionByIdService,
        },
        { provide: ProductionPlanningFindProductionOrderHeaderByIdService, useValue: findHeaderByIdService },
        {
          provide: ProductionPlanningUpdateProductionOrderHeaderByIdService,
          useValue: updateHeaderByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningFinishProductionProductionOrderPositionEventHandler);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('BR-PROD-EVENT-001: rejects ISSUE without issueTypeId or non-empty observations', async () => {
    await expect(
      handler.main({ id: 'event-1', typeStop: 'ISSUE' as never }),
    ).rejects.toThrow(BadRequestException);
    expect(findEventByIdService.main).not.toHaveBeenCalled();
  });

  it('BR-PROD-EVENT-001: allows ISSUE when issueTypeId is present', async () => {
    findEventByIdService.main.mockResolvedValue({
      id: 'event-1',
      productionOrderPositionId: 'pos-1',
      processId: '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be',
      startAt: '2026-07-12T10:00:00.000Z',
      totalWeight: null,
    });
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      productionOrderHeaderId: 'header-1',
      totalWeight: 0,
      totalDuration: 0,
    });
    findHeaderByIdService.main.mockResolvedValue({ id: 'header-1', totalWeight: 0, totalDuration: 0 });
    getPositionsService.main.mockResolvedValue([]);

    await expect(
      handler.main({ id: 'event-1', typeStop: 'ISSUE' as never, issueTypeId: 'issue-1' }),
    ).resolves.toBe(true);
  });

  it('closes the event with duration in seconds and no-Z timezone-formatted endAt when timezone is given', async () => {
    findEventByIdService.main.mockResolvedValue({
      id: 'event-1',
      productionOrderPositionId: 'pos-1',
      processId: '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be',
      startAt: '2026-07-12T10:00:00.000Z',
      totalWeight: null,
    });
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      productionOrderHeaderId: 'header-1',
      status: 'IN_PROGRESS',
      totalWeight: 1000,
      totalDuration: 500,
    });
    findHeaderByIdService.main.mockResolvedValue({
      id: 'header-1',
      totalWeight: 2000,
      totalDuration: 1500,
    });
    getPositionsService.main.mockResolvedValue([{ id: 'pos-2', status: 'IN_PROGRESS' }]);

    await handler.main(
      { id: 'event-1', totalWeight: 500, typeStop: 'PROCESS_COMPLETED' as never },
      undefined,
      { timezone: 'Europe/Madrid' },
    );

    expect(updateEventByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'event-1',
        status: 'DONE',
        totalWeight: 500,
        typeStop: 'PROCESS_COMPLETED',
        totalDuration: 1800, // 10:30 - 10:00 = 30 min = 1800s
        endAt: '2026-07-12 12:30:00', // no trailing Z: reinterpreted by the timezone VO
      }),
      undefined,
      { timezone: 'Europe/Madrid' },
    );
  });

  it('BR-PROD-POSITION accumulation: initial weighing process accumulates position.totalWeight and header.totalWeight, transitions position to ON_HOLD', async () => {
    findEventByIdService.main.mockResolvedValue({
      id: 'event-1',
      productionOrderPositionId: 'pos-1',
      processId: '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be', // INITIAL_WEIGHING_PROCESS_ID
      startAt: '2026-07-12T10:00:00.000Z',
      totalWeight: null,
    });
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      productionOrderHeaderId: 'header-1',
      totalWeight: 1000,
      totalDuration: 500,
    });
    findHeaderByIdService.main.mockResolvedValue({ id: 'header-1', totalWeight: 2000, totalDuration: 1500 });
    getPositionsService.main.mockResolvedValue([{ id: 'pos-2', status: 'IN_PROGRESS' }]);

    await handler.main({ id: 'event-1', totalWeight: 500, typeStop: 'PROCESS_COMPLETED' as never });

    expect(updatePositionByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'pos-1', status: 'ON_HOLD', totalWeight: 1500, totalDuration: 2300 }),
      undefined,
      undefined,
    );
    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'header-1', totalWeight: 2500, totalDuration: 3300 }),
      undefined,
      undefined,
    );
    // No sibling remains in progress? one does in this test (pos-2), so header status untouched.
    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      expect.not.objectContaining({ status: expect.anything() }),
      undefined,
      undefined,
    );
  });

  it('BR-PROD-POSITION accumulation: primary conditioning process accumulates totalKilosProcessed/totalProcessedWeight instead', async () => {
    findEventByIdService.main.mockResolvedValue({
      id: 'event-1',
      productionOrderPositionId: 'pos-1',
      processId: 'ef8745d8-c9af-4983-8656-6a4ad4e7fb97', // PRIMARY_CONDITIONING_PROCESS_ID
      startAt: '2026-07-12T10:00:00.000Z',
      totalWeight: null,
    });
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      productionOrderHeaderId: 'header-1',
      totalKilosProcessed: 300,
      totalDuration: 0,
    });
    findHeaderByIdService.main.mockResolvedValue({
      id: 'header-1',
      totalProcessedWeight: 700,
      totalDuration: 0,
    });
    getPositionsService.main.mockResolvedValue([]);

    await handler.main({ id: 'event-1', totalWeight: 200, typeStop: 'PROCESS_COMPLETED' as never });

    expect(updatePositionByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ totalKilosProcessed: 500 }),
      undefined,
      undefined,
    );
    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ totalProcessedWeight: 900, status: 'ON_HOLD' }),
      undefined,
      undefined,
    );
  });

  it('emits productionPlanning.productionOrderPosition.updated with the position id (D7 live push)', async () => {
    findEventByIdService.main.mockResolvedValue({
      id: 'event-1',
      productionOrderPositionId: 'pos-1',
      processId: '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be',
      startAt: '2026-07-12T10:00:00.000Z',
      totalWeight: null,
    });
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      productionOrderHeaderId: 'header-1',
      totalWeight: 0,
      totalDuration: 0,
    });
    findHeaderByIdService.main.mockResolvedValue({ id: 'header-1', totalWeight: 0, totalDuration: 0 });
    getPositionsService.main.mockResolvedValue([]);

    await handler.main({ id: 'event-1', totalWeight: 500, typeStop: 'PROCESS_COMPLETED' as never });

    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.productionOrderPosition.updated',
      expect.objectContaining({ payload: 'pos-1' }),
    );
  });
});
