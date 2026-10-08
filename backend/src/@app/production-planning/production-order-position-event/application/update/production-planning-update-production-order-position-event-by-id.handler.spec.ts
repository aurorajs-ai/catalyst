import { ProductionPlanningDrizzleProductionOrderHeaderRepository } from '@app/production-planning/production-order-header/index.js';
import { ProductionPlanningFindProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/find/production-planning-find-production-order-position-event-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.service.js';
import { ProductionPlanningDrizzleProductionOrderPositionEventRepository } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.js';
import {
  ProductionPlanningDrizzleProductionOrderPositionRepository,
  ProductionPlanningFindProductionOrderPositionByIdService,
} from '@app/production-planning/production-order-position/index.js';
import {
  INITIAL_WEIGHING_PROCESS_ID,
  PRIMARY_CONDITIONING_PROCESS_ID,
} from '@app/production-planning/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdHandler } from './production-planning-update-production-order-position-event-by-id.handler.js';

const TX = { sentinel: 'tx' };
const EVENT_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const POSITION_ID = '5d6e2b3a-1f4c-4b8a-9c3e-2a7d8f6b1e0a';
const HEADER_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const OTHER_PROCESS_ID = '97833e74-f839-47c4-9875-1e07563ed594';
const POSITION_UPDATED_TOPIC = 'productionPlanning.productionOrderPosition.updated';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;

// Shape of a raw row from the locked read: Drizzle `timestamp` columns come back as strings.
const storedDoneEvent = (overrides: Record<string, unknown> = {}) => ({
  id: EVENT_ID,
  productionOrderPositionId: POSITION_ID,
  processId: INITIAL_WEIGHING_PROCESS_ID,
  status: 'DONE',
  startAt: '2026-07-12 10:00:00+00',
  endAt: '2026-07-12 11:00:00+00',
  totalDuration: 3600,
  totalWeight: 50000,
  ...overrides,
});

const storedInProgressEvent = (overrides: Record<string, unknown> = {}) =>
  storedDoneEvent({
    status: 'IN_PROGRESS',
    endAt: null,
    totalDuration: null,
    totalWeight: null,
    ...overrides,
  });

describe('ProductionPlanningUpdateProductionOrderPositionEventByIdHandler — edit cascade', () => {
  let handler: ProductionPlanningUpdateProductionOrderPositionEventByIdHandler;
  let committed: boolean;
  let committedWhenPositionUpdatedEmitted: boolean[];

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const eventRepository = { findByIdForUpdate: vi.fn() };
  const positionRepository = { incrementAccumulators: vi.fn() };
  const headerRepository = { incrementAccumulators: vi.fn() };
  const findPositionByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  // Mirrors drizzle: the callback runs, a rejection propagates (rollback), a resolution commits.
  const db = {
    transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => {
      const result = await callback(TX);
      committed = true;
      return result;
    }),
  };

  const positionUpdatedEmits = () =>
    eventEmitter.emit.mock.calls.filter(([topic]) => topic === POSITION_UPDATED_TOPIC);

  const run = (payload: Record<string, unknown>) =>
    handler.main({ id: EVENT_ID, ...payload } as never, undefined, handlerMeta);

  const txOptions = expect.objectContaining({ transaction: TX });

  beforeEach(async () => {
    vi.clearAllMocks();
    committed = false;
    committedWhenPositionUpdatedEmitted = [];

    eventEmitter.emit.mockImplementation((topic: string) => {
      if (topic === POSITION_UPDATED_TOPIC) committedWhenPositionUpdatedEmitted.push(committed);
    });
    eventRepository.findByIdForUpdate.mockResolvedValue(storedDoneEvent());
    findPositionByIdService.main.mockResolvedValue({
      id: POSITION_ID,
      productionOrderHeaderId: HEADER_ID,
    });
    findByIdService.main.mockResolvedValue({ id: EVENT_ID });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductionPlanningUpdateProductionOrderPositionEventByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: ProductionPlanningUpdateProductionOrderPositionEventByIdService,
          useValue: updateByIdService,
        },
        {
          provide: ProductionPlanningFindProductionOrderPositionEventByIdService,
          useValue: findByIdService,
        },
        {
          provide: ProductionPlanningDrizzleProductionOrderPositionEventRepository,
          useValue: eventRepository,
        },
        {
          provide: ProductionPlanningDrizzleProductionOrderPositionRepository,
          useValue: positionRepository,
        },
        {
          provide: ProductionPlanningDrizzleProductionOrderHeaderRepository,
          useValue: headerRepository,
        },
        {
          provide: ProductionPlanningFindProductionOrderPositionByIdService,
          useValue: findPositionByIdService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    handler = moduleRef.get(ProductionPlanningUpdateProductionOrderPositionEventByIdHandler);
  });

  const expectIncrements = (deltas: Record<string, number>) => {
    expect(positionRepository.incrementAccumulators).toHaveBeenCalledTimes(1);
    expect(positionRepository.incrementAccumulators).toHaveBeenCalledWith(
      POSITION_ID,
      deltas,
      txOptions,
    );
    expect(headerRepository.incrementAccumulators).toHaveBeenCalledTimes(1);
    expect(headerRepository.incrementAccumulators).toHaveBeenCalledWith(
      HEADER_ID,
      deltas,
      txOptions,
    );
  };

  const expectNoAccumulatorWrite = () => {
    expect(positionRepository.incrementAccumulators).not.toHaveBeenCalled();
    expect(headerRepository.incrementAccumulators).not.toHaveBeenCalled();
  };

  const expectNothingWritten = () => {
    expect(updateByIdService.main).not.toHaveBeenCalled();
    expectNoAccumulatorWrite();
    expect(positionUpdatedEmits()).toHaveLength(0);
  };

  describe('transaction threading', () => {
    it('runs the locked read, the event update and the position lookup on the transaction', async () => {
      await run({ totalWeight: 60000 });

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(eventRepository.findByIdForUpdate).toHaveBeenCalledWith(EVENT_ID, txOptions);
      expect(updateByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ id: EVENT_ID, totalWeight: 60000 }),
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: TX }),
        }),
      );
      expect(findPositionByIdService.main).toHaveBeenCalledWith(
        POSITION_ID,
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: TX }),
        }),
      );
    });

    it('answers 404 and writes nothing when the event does not exist', async () => {
      eventRepository.findByIdForUpdate.mockResolvedValue(undefined);

      await expect(run({ totalWeight: 1 })).rejects.toThrow(NotFoundException);
      expectNothingWritten();
    });
  });

  describe('weight delta by process bucket', () => {
    it('moves newWeight - oldWeight inside the same bucket', async () => {
      await run({ totalWeight: 60000 });

      expectIncrements({ totalWeight: 10000 });
    });

    it('moves the weight between buckets when the process changes', async () => {
      await run({ processId: PRIMARY_CONDITIONING_PROCESS_ID });

      expectIncrements({ totalWeight: -50000, totalProcessedWeight: 50000 });
    });

    it('moves the NEW weight into the new bucket and removes the OLD weight from the old one', async () => {
      await run({ processId: PRIMARY_CONDITIONING_PROCESS_ID, totalWeight: 52000 });

      expectIncrements({ totalWeight: -50000, totalProcessedWeight: 52000 });
    });

    it('contributes nothing for a process without bucket', async () => {
      eventRepository.findByIdForUpdate.mockResolvedValue(
        storedDoneEvent({ processId: OTHER_PROCESS_ID }),
      );

      await run({ totalWeight: 60000 });

      expectNoAccumulatorWrite();
    });

    it('subtracts the old weight when leaving a bucket for a process without bucket', async () => {
      await run({ processId: OTHER_PROCESS_ID });

      expectIncrements({ totalWeight: -50000 });
    });

    it('adds the weight when entering a bucket from a process without bucket', async () => {
      eventRepository.findByIdForUpdate.mockResolvedValue(
        storedDoneEvent({ processId: OTHER_PROCESS_ID }),
      );

      await run({ processId: PRIMARY_CONDITIONING_PROCESS_ID });

      expectIncrements({ totalProcessedWeight: 50000 });
    });

    it('counts a null stored weight as 0', async () => {
      eventRepository.findByIdForUpdate.mockResolvedValue(storedDoneEvent({ totalWeight: null }));

      await run({ totalWeight: 3000 });

      expectIncrements({ totalWeight: 3000 });
    });

    it('counts a weight cleared to null as 0', async () => {
      await run({ totalWeight: null });

      expectIncrements({ totalWeight: -50000 });
    });
  });

  describe('duration recompute and delta', () => {
    it('recomputes the duration from the resulting dates and cascades the delta', async () => {
      await run({ endAt: '2026-07-12T11:10:00.000Z' });

      expect(updateByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ id: EVENT_ID, totalDuration: 4200 }),
        undefined,
        expect.anything(),
      );
      expectIncrements({ totalDuration: 600 });
    });

    it('recomputes from a stored endAt when only startAt is submitted', async () => {
      await run({ startAt: '2026-07-12T09:50:00.000Z' });

      expect(updateByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ totalDuration: 4200 }),
        undefined,
        expect.anything(),
      );
      expectIncrements({ totalDuration: 600 });
    });

    it('counts a null previous duration as 0', async () => {
      eventRepository.findByIdForUpdate.mockResolvedValue(storedDoneEvent({ totalDuration: null }));

      await run({ observations: 'touch' });

      expectIncrements({ totalDuration: 3600 });
    });

    it('rounds the duration to whole seconds', async () => {
      await run({ endAt: '2026-07-12T11:00:00.600Z' });

      expect(updateByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ totalDuration: 3601 }),
        undefined,
        expect.anything(),
      );
      expectIncrements({ totalDuration: 1 });
    });

    it('combines duration and weight deltas in ONE map per aggregate', async () => {
      await run({ endAt: '2026-07-12T11:10:00.000Z', totalWeight: 60000 });

      expectIncrements({ totalDuration: 600, totalWeight: 10000 });
    });

    it('issues no increment when every delta is zero', async () => {
      await run({ observations: 'only a note' });

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
      expectNoAccumulatorWrite();
    });
  });

  describe('IN_PROGRESS event', () => {
    beforeEach(() => {
      eventRepository.findByIdForUpdate.mockResolvedValue(storedInProgressEvent());
    });

    it('touches no accumulator and leaves totalDuration out of the update', async () => {
      await run({ startAt: '2026-07-12T09:00:00.000Z', totalWeight: 7000 });

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
      expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('totalDuration');
      expect(findPositionByIdService.main).not.toHaveBeenCalled();
      expectNoAccumulatorWrite();
    });
  });

  describe('validation of the resulting state (400, nothing written)', () => {
    it('rejects an endAt on an IN_PROGRESS event', async () => {
      eventRepository.findByIdForUpdate.mockResolvedValue(storedInProgressEvent());

      await expect(run({ endAt: '2026-07-12T12:00:00.000Z' })).rejects.toThrow(BadRequestException);
      expectNothingWritten();
    });

    it('rejects an endAt earlier than startAt when only endAt is submitted', async () => {
      await expect(run({ endAt: '2026-07-12T09:00:00.000Z' })).rejects.toThrow(BadRequestException);
      expectNothingWritten();
    });

    it('rejects a startAt later than the stored endAt when only startAt is submitted', async () => {
      await expect(run({ startAt: '2026-07-12T12:00:00.000Z' })).rejects.toThrow(
        BadRequestException,
      );
      expectNothingWritten();
    });

    it('rejects a DONE event left without startAt', async () => {
      await expect(run({ startAt: null })).rejects.toThrow(BadRequestException);
      expectNothingWritten();
    });

    it('rejects a DONE event left without endAt', async () => {
      await expect(run({ endAt: null })).rejects.toThrow(BadRequestException);
      expectNothingWritten();
    });

    it.each(['totalDuration', 'status'])(
      'rejects a client-sent %s (read-only contract)',
      async (field) => {
        await expect(run({ [field]: field === 'status' ? 'DONE' : 1 })).rejects.toThrow(
          BadRequestException,
        );
        expectNothingWritten();
      },
    );

    it('accepts an endAt equal to startAt (zero duration)', async () => {
      await run({ endAt: '2026-07-12T10:00:00.000Z' });

      expectIncrements({ totalDuration: -3600 });
    });
  });

  describe('position updated event', () => {
    it('emits once, with the position id, only after the transaction committed', async () => {
      await run({ totalWeight: 60000 });

      expect(positionUpdatedEmits()).toEqual([
        [POSITION_UPDATED_TOPIC, expect.objectContaining({ payload: POSITION_ID })],
      ]);
      expect(committedWhenPositionUpdatedEmitted).toEqual([true]);
    });

    it('does not emit when validation rejects the edit', async () => {
      await expect(run({ endAt: '2026-07-12T09:00:00.000Z' })).rejects.toThrow(BadRequestException);

      expect(positionUpdatedEmits()).toHaveLength(0);
    });

    it('does not emit when a write fails and the transaction rolls back', async () => {
      headerRepository.incrementAccumulators.mockRejectedValue(new Error('header write failed'));

      await expect(run({ totalWeight: 60000 })).rejects.toThrow('header write failed');

      expect(committed).toBe(false);
      expect(positionUpdatedEmits()).toHaveLength(0);
    });
  });
});
