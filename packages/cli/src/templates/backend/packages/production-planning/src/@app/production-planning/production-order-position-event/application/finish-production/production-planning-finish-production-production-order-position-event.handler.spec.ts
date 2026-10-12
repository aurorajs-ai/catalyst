import {
  ProductionPlanningDrizzleProductionOrderHeaderRepository,
  ProductionPlanningUpdateProductionOrderHeaderByIdService,
} from '@app/production-planning/production-order-header/index.js';
import {
  ProductionPlanningFindProductionOrderPositionEventByIdService,
  ProductionPlanningUpdateProductionOrderPositionEventByIdService,
} from '@app/production-planning/production-order-position-event/index.js';
import { ProductionPlanningDrizzleProductionOrderPositionEventRepository } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.js';
import {
  ProductionPlanningDrizzleProductionOrderPositionRepository,
  ProductionPlanningFindProductionOrderPositionByIdService,
  ProductionPlanningGetProductionOrderPositionsService,
  ProductionPlanningUpdateProductionOrderPositionByIdService,
} from '@app/production-planning/production-order-position/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ProductionPlanningFinishProductionProductionOrderPositionEventHandler } from './production-planning-finish-production-production-order-position-event.handler.js';

const INITIAL_WEIGHING = '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be';
const PRIMARY_CONDITIONING = 'ef8745d8-c9af-4983-8656-6a4ad4e7fb97';
const OTHER_PROCESS = '00000000-0000-4000-8000-000000000000';

describe('ProductionPlanningFinishProductionProductionOrderPositionEventHandler', () => {
  let handler: ProductionPlanningFinishProductionProductionOrderPositionEventHandler;
  const tx = { tag: 'tx' };
  const db = { transaction: vi.fn() };
  const eventRepository = { findByIdForUpdate: vi.fn() };
  const findEventByIdService = { main: vi.fn() };
  const updateEventByIdService = { main: vi.fn() };
  const findPositionByIdService = { main: vi.fn() };
  const getPositionsService = { main: vi.fn() };
  const updatePositionByIdService = { main: vi.fn() };
  const updateHeaderByIdService = { main: vi.fn() };
  const positionRepository = { incrementAccumulators: vi.fn() };
  const headerRepository = { incrementAccumulators: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — manual emit reads this.eventEmitter

  const txOptions = { transaction: tx };

  /** Arranges one finishable event of `processId` on pos-1 / header-1. */
  const arrange = (processId: string, siblings: unknown[] = []): void => {
    eventRepository.findByIdForUpdate.mockResolvedValue({ id: 'event-1', status: 'IN_PROGRESS' });
    findEventByIdService.main.mockResolvedValue({
      id: 'event-1',
      productionOrderPositionId: 'pos-1',
      processId,
      startAt: '2026-07-12T10:00:00.000Z',
      totalWeight: null,
    });
    findPositionByIdService.main.mockResolvedValue({
      id: 'pos-1',
      productionOrderHeaderId: 'header-1',
      // Stale totals that a read-modify-write would have summed: must never reach a write.
      totalWeight: 1000,
      totalProcessedWeight: 300,
      totalDuration: 500,
    });
    getPositionsService.main.mockResolvedValue(siblings);
  };

  const finish = (totalWeight?: number) =>
    handler.main({
      id: 'event-1',
      ...(totalWeight === undefined ? {} : { totalWeight }),
      typeStop: 'PROCESS_COMPLETED' as never,
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useFakeTimers().setSystemTime(new Date('2026-07-12T10:30:00.000Z'));
    db.transaction.mockImplementation(async (callback: (t: unknown) => unknown) => callback(tx));

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningFinishProductionProductionOrderPositionEventHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        {
          provide: ProductionPlanningDrizzleProductionOrderPositionEventRepository,
          useValue: eventRepository,
        },
        {
          provide: ProductionPlanningFindProductionOrderPositionEventByIdService,
          useValue: findEventByIdService,
        },
        {
          provide: ProductionPlanningUpdateProductionOrderPositionEventByIdService,
          useValue: updateEventByIdService,
        },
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
        {
          provide: ProductionPlanningDrizzleProductionOrderPositionRepository,
          useValue: positionRepository,
        },
        {
          provide: ProductionPlanningDrizzleProductionOrderHeaderRepository,
          useValue: headerRepository,
        },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningFinishProductionProductionOrderPositionEventHandler);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('BR-PROD-EVENT-001: rejects ISSUE without issueTypeId or non-empty observations', async () => {
    await expect(handler.main({ id: 'event-1', typeStop: 'ISSUE' as never })).rejects.toThrow(
      BadRequestException,
    );
    expect(findEventByIdService.main).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('BR-PROD-EVENT-001: allows ISSUE when issueTypeId is present', async () => {
    arrange(INITIAL_WEIGHING);

    await expect(
      handler.main({ id: 'event-1', typeStop: 'ISSUE' as never, issueTypeId: 'issue-1' }),
    ).resolves.toBe(true);
  });

  it('closes the event inside the transaction with duration in seconds and endAt as a UTC instant whatever the caller timezone', async () => {
    arrange(INITIAL_WEIGHING, [{ id: 'pos-2' }]);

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
        endAt: '2026-07-12T10:30:00.000Z',
      }),
      undefined,
      { timezone: 'Europe/Madrid', repositoryOptions: txOptions },
    );
  });

  describe('double finish guard', () => {
    it('rejects with 400 an event that is already DONE: nothing is written nor emitted', async () => {
      arrange(INITIAL_WEIGHING);
      eventRepository.findByIdForUpdate.mockResolvedValue({ id: 'event-1', status: 'DONE' });

      await expect(finish(500)).rejects.toThrow(BadRequestException);

      expect(eventRepository.findByIdForUpdate).toHaveBeenCalledWith('event-1', txOptions);
      expect(updateEventByIdService.main).not.toHaveBeenCalled();
      expect(updatePositionByIdService.main).not.toHaveBeenCalled();
      expect(positionRepository.incrementAccumulators).not.toHaveBeenCalled();
      expect(headerRepository.incrementAccumulators).not.toHaveBeenCalled();
      expect(updateHeaderByIdService.main).not.toHaveBeenCalled();
      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('rejects with 404 when the locked row is absent: nothing is written', async () => {
      arrange(INITIAL_WEIGHING);
      eventRepository.findByIdForUpdate.mockResolvedValue(undefined);

      await expect(finish(500)).rejects.toThrow(NotFoundException);

      expect(updateEventByIdService.main).not.toHaveBeenCalled();
      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });
  });

  describe('BR-PROD-HEADER-004 atomic accumulation', () => {
    it.each([
      ['initial weighing', INITIAL_WEIGHING, 500, { totalDuration: 1800, totalWeight: 500 }],
      [
        'primary conditioning',
        PRIMARY_CONDITIONING,
        200,
        { totalDuration: 1800, totalProcessedWeight: 200 },
      ],
      ['any other process', OTHER_PROCESS, 500, { totalDuration: 1800 }],
    ])(
      '%s: increments position and header with the exact deltas',
      async (_name, processId, weight, deltas) => {
        arrange(processId);

        await finish(weight);

        expect(positionRepository.incrementAccumulators).toHaveBeenCalledExactlyOnceWith(
          'pos-1',
          deltas,
          txOptions,
        );
        expect(headerRepository.incrementAccumulators).toHaveBeenCalledExactlyOnceWith(
          'header-1',
          deltas,
          txOptions,
        );
      },
    );

    it('a null weight (none in the payload nor the event) contributes duration only', async () => {
      arrange(INITIAL_WEIGHING);

      await finish();

      expect(positionRepository.incrementAccumulators).toHaveBeenCalledWith(
        'pos-1',
        { totalDuration: 1800 },
        txOptions,
      );
      expect(headerRepository.incrementAccumulators).toHaveBeenCalledWith(
        'header-1',
        { totalDuration: 1800 },
        txOptions,
      );
    });

    it('never reads previous totals to compute a sum: status updates carry no accumulator column', async () => {
      arrange(INITIAL_WEIGHING);

      await finish(500);

      const [positionUpdate] = updatePositionByIdService.main.mock.calls[0];
      expect(positionUpdate).toEqual({ id: 'pos-1', status: 'ON_HOLD' });
      const [headerUpdate] = updateHeaderByIdService.main.mock.calls[0];
      for (const column of ['totalDuration', 'totalWeight', 'totalProcessedWeight']) {
        expect(headerUpdate).not.toHaveProperty(column);
      }
    });

    it('runs every read and write on the transaction', async () => {
      arrange(INITIAL_WEIGHING);

      await finish(500);

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(eventRepository.findByIdForUpdate).toHaveBeenCalledExactlyOnceWith(
        'event-1',
        txOptions,
      );
      expect(findEventByIdService.main).toHaveBeenCalledWith('event-1', undefined, {
        repositoryOptions: txOptions,
      });
      const metaOf = (call: unknown[], index: number) => call[index];
      expect(metaOf(updateEventByIdService.main.mock.calls[0], 2)).toEqual({
        repositoryOptions: txOptions,
      });
      expect(findPositionByIdService.main).toHaveBeenCalledWith('pos-1', undefined, {
        repositoryOptions: txOptions,
      });
      expect(updatePositionByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'pos-1', status: 'ON_HOLD' }),
        undefined,
        { repositoryOptions: txOptions },
      );
      expect(getPositionsService.main).toHaveBeenCalledWith(expect.anything(), undefined, {
        repositoryOptions: txOptions,
      });
      expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'header-1' }),
        undefined,
        { repositoryOptions: txOptions },
      );
    });

    it('forwards the caller repositoryOptions (auditing) next to the transaction on every call', async () => {
      arrange(INITIAL_WEIGHING);
      const auditing = { tag: 'auditing' };
      const meta = { repositoryOptions: { auditing } } as never;
      const expected = { repositoryOptions: { auditing, transaction: tx } };

      await handler.main(
        { id: 'event-1', totalWeight: 500, typeStop: 'PROCESS_COMPLETED' as never },
        undefined,
        meta,
      );

      expect(eventRepository.findByIdForUpdate).toHaveBeenCalledWith('event-1', {
        auditing,
        transaction: tx,
      });
      expect(findEventByIdService.main).toHaveBeenCalledWith('event-1', undefined, expected);
      expect(updateEventByIdService.main.mock.calls[0][2]).toEqual(expected);
      expect(findPositionByIdService.main).toHaveBeenCalledWith('pos-1', undefined, expected);
      expect(updatePositionByIdService.main.mock.calls[0][2]).toEqual(expected);
      expect(getPositionsService.main.mock.calls[0][2]).toEqual(expected);
      expect(updateHeaderByIdService.main.mock.calls[0][2]).toEqual(expected);
      const options = { auditing, transaction: tx };
      expect(positionRepository.incrementAccumulators).toHaveBeenCalledWith(
        'pos-1',
        expect.anything(),
        options,
      );
      expect(headerRepository.incrementAccumulators).toHaveBeenCalledWith(
        'header-1',
        expect.anything(),
        options,
      );
    });

    it('keeps the header status untouched while a sibling position is IN_PROGRESS', async () => {
      arrange(INITIAL_WEIGHING, [{ id: 'pos-2' }]);

      await finish(500);

      expect(getPositionsService.main).toHaveBeenCalledWith(
        {
          where: {
            productionOrderHeaderId: { eq: 'header-1' },
            status: { eq: 'IN_PROGRESS' },
          },
        },
        undefined,
        { repositoryOptions: txOptions },
      );
      expect(updateHeaderByIdService.main).not.toHaveBeenCalled();
    });

    it('moves the header to ON_HOLD when no sibling remains IN_PROGRESS', async () => {
      arrange(INITIAL_WEIGHING, []);

      await finish(500);

      expect(updateHeaderByIdService.main).toHaveBeenCalledWith(
        { id: 'header-1', status: 'ON_HOLD' },
        undefined,
        { repositoryOptions: txOptions },
      );
    });

    it('a failing increment rejects the finish and emits nothing (the transaction rolls everything back)', async () => {
      arrange(INITIAL_WEIGHING);
      headerRepository.incrementAccumulators.mockRejectedValueOnce(new Error('header sum failed'));

      await expect(finish(500)).rejects.toThrow('header sum failed');

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });
  });

  it('emits productionPlanning.productionOrderPosition.updated with the position id only after the transaction commits (live push)', async () => {
    arrange(INITIAL_WEIGHING);
    let committed = false;
    db.transaction.mockImplementation(async (callback: (t: unknown) => unknown) => {
      const result = await callback(tx);
      committed = true;
      return result;
    });
    eventEmitter.emit.mockImplementation(() => {
      expect(committed).toBe(true);
    });

    await finish(500);

    expect(eventEmitter.emit).toHaveBeenCalledExactlyOnceWith(
      'productionPlanning.productionOrderPosition.updated',
      expect.objectContaining({ payload: 'pos-1' }),
    );
  });
});
