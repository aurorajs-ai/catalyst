/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import {
  ProductionPlanningProductionOrderPositionEvent,
  ProductionPlanningProductionOrderPositionEventStatusEnum,
  ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
} from '@api/graphql.js';
// Deep leaf imports (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require (header <-> position <-> position-event), leaving the
// class undefined at decoration time and crashing NestJS DI at boot.
import { ProductionPlanningDrizzleProductionOrderHeaderRepository } from '@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.repository.js';
import { ProductionPlanningFindProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/find/production-planning-find-production-order-position-event-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.service.js';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain/index.js';
import { ProductionPlanningDrizzleProductionOrderPositionEventRepository } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import {
  ProductionPlanningDrizzleProductionOrderPositionRepository,
  type ProductionPlanningPositionAccumulatorDeltas,
} from '@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.repository.js';
import {
  INITIAL_WEIGHING_PROCESS_ID,
  PRIMARY_CONDITIONING_PROCESS_ID,
} from '@app/production-planning/shared/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdPayload } from '../production-planning-production-order-position-event.payload-types.js';

// #region customizations
type AccumulatorColumn = keyof ProductionPlanningPositionAccumulatorDeltas;

/** What a finished event contributes to the lot and campaign accumulators. */
interface EventContribution {
  processId: string;
  weight: number;
  duration: number;
}

// Same mapping as `finish-production` (BR-PROD-POSITION-001); any other process feeds no bucket.
const WEIGHT_BUCKET_BY_PROCESS: Record<string, AccumulatorColumn> = {
  [INITIAL_WEIGHING_PROCESS_ID]: 'totalWeight',
  [PRIMARY_CONDITIONING_PROCESS_ID]: 'totalProcessedWeight',
};

// Stored rows carry timestamps as Postgres strings; the payload carries ISO strings.
const toEpochMs = (instant: string): number => new Date(instant).getTime();

const durationSeconds = (startAt: string, endAt: string): number =>
  Math.round((toEpochMs(endAt) - toEpochMs(startAt)) / 1000);

/**
 * Accumulator movement of replacing `before` by `after`: the old contribution is withdrawn from
 * its bucket and the new one added to its own, so a same-bucket edit nets to `new - old`.
 * Zero entries are dropped.
 */
function accumulatorDeltas(
  before: EventContribution,
  after: EventContribution,
): ProductionPlanningPositionAccumulatorDeltas {
  const deltas: ProductionPlanningPositionAccumulatorDeltas = {
    totalDuration: after.duration - before.duration,
  };
  const move = (processId: string, weight: number): void => {
    const bucket = WEIGHT_BUCKET_BY_PROCESS[processId];
    if (bucket) deltas[bucket] = (deltas[bucket] ?? 0) + weight;
  };
  move(before.processId, -before.weight);
  move(after.processId, after.weight);

  return Object.fromEntries(
    Object.entries(deltas).filter(([, delta]) => delta !== 0),
  ) as ProductionPlanningPositionAccumulatorDeltas;
}

/** Validates the state the edit would leave behind, not the submitted fragment alone. */
function assertConsistentDates(
  status: string,
  startAt: string | null | undefined,
  endAt: string | null | undefined,
): void {
  if (status === ProductionPlanningProductionOrderPositionEventStatusEnum.IN_PROGRESS && endAt) {
    throw new BadRequestException(
      'An in-progress event cannot have an endAt; finishing the event sets it.',
    );
  }
  if (
    status === ProductionPlanningProductionOrderPositionEventStatusEnum.DONE &&
    (!startAt || !endAt)
  ) {
    throw new BadRequestException('A finished event requires both startAt and endAt.');
  }
  if (startAt && endAt && toEpochMs(endAt) < toEpochMs(startAt)) {
    throw new BadRequestException('endAt cannot be earlier than startAt.');
  }
}
// #endregion

@Injectable()
export class ProductionPlanningUpdateProductionOrderPositionEventByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateProductionOrderPositionEventByIdService,
    private readonly findByIdService: ProductionPlanningFindProductionOrderPositionEventByIdService,
    // #region customizations
    private readonly eventRepository: ProductionPlanningDrizzleProductionOrderPositionEventRepository,
    private readonly positionRepository: ProductionPlanningDrizzleProductionOrderPositionRepository,
    private readonly headerRepository: ProductionPlanningDrizzleProductionOrderHeaderRepository,
    private readonly findPositionByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    // #endregion
  ) {}

  @EmitEvent('productionPlanning.productionOrderPositionEvent.updated')
  @ApplySchema({
    schema: ProductionPlanningProductionOrderPositionEventFieldSchema,
    operation: 'update',
  })
  async main(
    payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent> {
    // #region customizations
    // The edit and its accumulator cascade commit or roll back together. The repository's
    // pre-read inside `updateById` joins this transaction (`executeFindFirst` resolves its
    // connection from `handlerMeta.repositoryOptions.transaction`, as does `executeUpdate`), so it
    // never waits on the row lock taken below; a plain SELECT would not block on it anyway.
    const positionId = await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };

      // Locked so concurrent edits of the same event serialize on a stable "before" state.
      const stored = await this.eventRepository.findByIdForUpdate(payload.id, {
        transaction: tx,
      });

      if (!stored) {
        throw new NotFoundException(
          `ProductionPlanningProductionOrderPositionEvent with id: ${payload.id}, not found`,
        );
      }

      // Submitted values win over stored ones; an explicit null clears the field. `status` and
      // `totalDuration` are readOnly in the schema, so `@ApplySchema` already rejects a payload
      // that carries them — the server alone derives the duration below.
      const resulting = {
        processId: payload.processId ?? stored.processId,
        startAt: payload.startAt !== undefined ? payload.startAt : stored.startAt,
        endAt: payload.endAt !== undefined ? payload.endAt : stored.endAt,
        totalWeight: payload.totalWeight !== undefined ? payload.totalWeight : stored.totalWeight,
      };
      assertConsistentDates(stored.status, resulting.startAt, resulting.endAt);

      const isDone =
        stored.status === ProductionPlanningProductionOrderPositionEventStatusEnum.DONE;
      const newDuration = isDone ? durationSeconds(resulting.startAt!, resulting.endAt!) : null;

      // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
      // Obj.diff recurses into arrays/objects and would emit only the changed
      // fragment, which then overwrites the whole column on persist (silent
      // data loss, reproduced twice in production) — see
      // cliter/harness-rules/persistence-integrity.md.
      const submitted: Record<string, unknown> = {
        ...payload,
        ...(newDuration === null ? {} : { totalDuration: newDuration }),
      };
      const dataToUpdate = Obj.diffAtomic(submitted, stored);
      await this.updateByIdService.main(
        {
          ...dataToUpdate,
          id: payload.id,
        } as ProductionPlanningUpdateProductionOrderPositionEventByIdPayload,
        constraint,
        txHandlerMeta,
      );

      // Only finished events contribute to the accumulators; the edit never changes the status.
      if (newDuration !== null) {
        const deltas = accumulatorDeltas(
          {
            processId: stored.processId,
            weight: stored.totalWeight ?? 0,
            duration: stored.totalDuration ?? 0,
          },
          {
            processId: resulting.processId,
            weight: resulting.totalWeight ?? 0,
            duration: newDuration,
          },
        );

        if (Object.keys(deltas).length > 0) {
          const position = await this.findPositionByIdService.main(
            stored.productionOrderPositionId,
            undefined,
            txHandlerMeta,
          );
          const options = txHandlerMeta.repositoryOptions;
          await this.positionRepository.incrementAccumulators(position.id, deltas, options);
          await this.headerRepository.incrementAccumulators(
            position.productionOrderHeaderId,
            deltas,
            options,
          );
        }
      }

      return stored.productionOrderPositionId;
    });

    // Manual emit (not `@EmitEvent`): the position id comes from the stored event, and the emit
    // must follow the commit so the live-push refresh never reads pre-edit totals.
    this.eventEmitter.emit('productionPlanning.productionOrderPosition.updated', {
      payload: positionId,
      meta: { timestamp: new Date().toISOString() },
    });
    // #endregion

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
