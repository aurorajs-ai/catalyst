import {
  ProductionPlanningFindProductionOrderHeaderByIdService,
  ProductionPlanningUpdateProductionOrderHeaderByIdService,
} from '@app/production-planning/production-order-header/index.js';
import {
  ProductionPlanningCreateProductionOrderPositionEventService,
  ProductionPlanningFindProductionOrderPositionEventByIdService,
} from '@app/production-planning/production-order-position-event/index.js';
import {
  ProductionPlanningFindProductionOrderPositionByIdService,
  ProductionPlanningUpdateProductionOrderPositionByIdService,
} from '@app/production-planning/production-order-position/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ProductionPlanningCreateProductionOrderPositionEventHandler } from './production-planning-create-production-order-position-event.handler.js';

describe('ProductionPlanningCreateProductionOrderPositionEventHandler', () => {
  let handler: ProductionPlanningCreateProductionOrderPositionEventHandler;
  const createService = { main: vi.fn() };
  const findEventByIdService = { main: vi.fn() };
  const findPositionByIdService = { main: vi.fn() };
  const updatePositionByIdService = { main: vi.fn() };
  const findHeaderByIdService = { main: vi.fn() };
  const updateHeaderByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent + manual emit read this.eventEmitter

  // @ApplySchema fires inside TestingModule (catalyst-backend-testing gotcha):
  // the payload must satisfy the FieldSchema (real UUIDs, valid enum values).
  const EVENT_ID = 'a1e2c3d4-0000-4000-8000-000000000001';
  const POSITION_ID = 'a1e2c3d4-0000-4000-8000-000000000002';
  const PROCESS_ID = 'a1e2c3d4-0000-4000-8000-000000000003';
  const HEADER_ID = 'a1e2c3d4-0000-4000-8000-000000000004';
  const ACCOUNT_ID = 'a1e2c3d4-0000-4000-8000-000000000005';
  const SPOOFED_ACCOUNT_ID = 'a1e2c3d4-0000-4000-8000-00000000dead';

  const basePayload = {
    id: EVENT_ID,
    productionOrderPositionId: POSITION_ID,
    processId: PROCESS_ID,
    typeStop: 'WORK_STOP',
  } as never;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useFakeTimers().setSystemTime(new Date('2026-07-13T08:00:00.000Z'));

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningCreateProductionOrderPositionEventHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: ProductionPlanningCreateProductionOrderPositionEventService,
          useValue: createService,
        },
        {
          provide: ProductionPlanningFindProductionOrderPositionEventByIdService,
          useValue: findEventByIdService,
        },
        {
          provide: ProductionPlanningFindProductionOrderPositionByIdService,
          useValue: findPositionByIdService,
        },
        {
          provide: ProductionPlanningUpdateProductionOrderPositionByIdService,
          useValue: updatePositionByIdService,
        },
        {
          provide: ProductionPlanningFindProductionOrderHeaderByIdService,
          useValue: findHeaderByIdService,
        },
        {
          provide: ProductionPlanningUpdateProductionOrderHeaderByIdService,
          useValue: updateHeaderByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningCreateProductionOrderPositionEventHandler);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('BR-PROD-HEADER-001 / BR-PROD-POSITION-003: first event stamps startDate on position and header (both were null) and transitions both to IN_PROGRESS', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
      startDate: null,
    });
    findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, startDate: null });
    findEventByIdService.main.mockResolvedValue({ id: EVENT_ID });

    const result = await handler.main(ACCOUNT_ID, basePayload);

    expect(createService.main).toHaveBeenCalled();
    expect(updatePositionByIdService.main).toHaveBeenCalledWith(
      {
        id: POSITION_ID,
        status: 'IN_PROGRESS',
        startDate: '2026-07-13T08:00:00.000Z',
      },
      undefined,
      undefined,
    );
    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      {
        id: HEADER_ID,
        status: 'IN_PROGRESS',
        startDate: '2026-07-13T08:00:00.000Z',
      },
      undefined,
      undefined,
    );
    expect(result).toMatchObject({ id: EVENT_ID });
  });

  it('BR-PROD-HEADER-001: subsequent events keep the historic startDate (unconditional IN_PROGRESS, conditional startDate)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
      startDate: '2026-07-01T09:00:00.000Z',
    });
    findHeaderByIdService.main.mockResolvedValue({
      id: HEADER_ID,
      startDate: '2026-06-30T07:00:00.000Z',
    });
    findEventByIdService.main.mockResolvedValue({ id: EVENT_ID });

    await handler.main(ACCOUNT_ID, basePayload);

    expect(updatePositionByIdService.main).toHaveBeenCalledWith(
      { id: POSITION_ID, status: 'IN_PROGRESS' },
      undefined,
      undefined,
    );
    expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
      { id: HEADER_ID, status: 'IN_PROGRESS' },
      undefined,
      undefined,
    );
  });

  it('emits productionPlanning.productionOrderPosition.updated with the position id (D7 live push)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
      startDate: null,
    });
    findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, startDate: null });
    findEventByIdService.main.mockResolvedValue({ id: EVENT_ID });

    await handler.main(ACCOUNT_ID, basePayload);

    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.productionOrderPosition.updated',
      expect.objectContaining({ payload: POSITION_ID }),
    );
  });

  it('emits productionPlanning.productionOrderPosition.updated AFTER the header IN_PROGRESS update, so the live-push refresh re-query never reads a stale header (round 2 INFO fix)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
      startDate: null,
    });
    findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, startDate: null });
    findEventByIdService.main.mockResolvedValue({ id: EVENT_ID });

    await handler.main(ACCOUNT_ID, basePayload);

    expect(updateHeaderByIdService.main).toHaveBeenCalled();
    expect(eventEmitter.emit).toHaveBeenCalled();
    const headerUpdateOrder = updateHeaderByIdService.main.mock.invocationCallOrder[0];
    const emitOrder = eventEmitter.emit.mock.invocationCallOrder[0];
    expect(headerUpdateOrder).toBeLessThan(emitOrder);
  });

  it('still emits the live-push signal when the header update rejects (event + position are already persisted), propagating the failure (code-review finding 3)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
      startDate: null,
    });
    findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, startDate: null });
    updateHeaderByIdService.main.mockRejectedValueOnce(new Error('header update failed'));

    await expect(handler.main(ACCOUNT_ID, basePayload)).rejects.toThrow('header update failed');

    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.productionOrderPosition.updated',
      expect.objectContaining({ payload: POSITION_ID }),
    );
  });

  it('throws NotFoundException when the header was deleted concurrently, still emitting the live-push signal (code-review finding 3)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
      startDate: null,
    });
    findHeaderByIdService.main.mockResolvedValueOnce(null);

    await expect(handler.main(ACCOUNT_ID, basePayload)).rejects.toThrow(NotFoundException);

    expect(updateHeaderByIdService.main).not.toHaveBeenCalled();
    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'productionPlanning.productionOrderPosition.updated',
      expect.objectContaining({ payload: POSITION_ID }),
    );
  });

  it('threads a real handlerMeta through to createService.main (round 2 INFO fix)', async () => {
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
      startDate: null,
    });
    findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, startDate: null });
    findEventByIdService.main.mockResolvedValue({ id: EVENT_ID });
    const handlerMeta: HandlerMeta = {
      timezone: 'Europe/Madrid',
      repositoryOptions: {
        auditing: { account: { id: ACCOUNT_ID, email: 'operator@test.io' } },
      },
    };

    await handler.main(ACCOUNT_ID, basePayload, handlerMeta);

    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: EVENT_ID, accountId: ACCOUNT_ID }),
      handlerMeta,
    );
  });

  describe('server-side operator attribution (accountId)', () => {
    beforeEach(() => {
      findPositionByIdService.main.mockResolvedValue({
        id: POSITION_ID,
        productionOrderHeaderId: HEADER_ID,
        startDate: null,
      });
      findHeaderByIdService.main.mockResolvedValue({ id: HEADER_ID, startDate: null });
      findEventByIdService.main.mockResolvedValue({ id: EVENT_ID });
    });

    it('stamps the authenticated account id into the persisted payload when the client omits accountId', async () => {
      await handler.main(ACCOUNT_ID, basePayload);

      expect(createService.main).toHaveBeenCalledWith(
        expect.objectContaining({ id: EVENT_ID, accountId: ACCOUNT_ID }),
        undefined,
      );
    });

    it('overrides a client-supplied (spoofed) accountId with the authenticated account id', async () => {
      const spoofedPayload = {
        ...(basePayload as Record<string, unknown>),
        accountId: SPOOFED_ACCOUNT_ID,
      } as never;

      await handler.main(ACCOUNT_ID, spoofedPayload);

      expect(createService.main).toHaveBeenCalledWith(
        expect.objectContaining({ accountId: ACCOUNT_ID }),
        undefined,
      );
      expect(createService.main).not.toHaveBeenCalledWith(
        expect.objectContaining({ accountId: SPOOFED_ACCOUNT_ID }),
        undefined,
      );
    });
  });
});
