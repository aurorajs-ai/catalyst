/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import {
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningProductionOrderPositionEventStatusEnum,
  ProductionPlanningProductionOrderPositionEventTypeStopEnum,
  ProductionPlanningProductionOrderPositionStatusEnum,
  ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdDto } from '@api/production-planning/production-order-position-event/index.js';
// Deep leaf imports (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require (header <-> position <-> position-event), leaving the
// class undefined at decoration time and crashing NestJS DI at boot.
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/update/production-planning-update-production-order-header-by-id.service.js';
import { ProductionPlanningDrizzleProductionOrderHeaderRepository } from '@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.repository.js';
import { ProductionPlanningFindProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/find/production-planning-find-production-order-position-event-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.service.js';
import { ProductionPlanningDrizzleProductionOrderPositionEventRepository } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/application/get/production-planning-get-production-order-positions.service.js';
import { ProductionPlanningUpdateProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/update/production-planning-update-production-order-position-by-id.service.js';
import {
  ProductionPlanningDrizzleProductionOrderPositionRepository,
  type ProductionPlanningPositionAccumulatorDeltas,
} from '@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.repository.js';
import { WEIGHT_BUCKET_BY_PROCESS } from '@app/production-planning/shared/index.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
type FinishProductionPayload =
  | ProductionPlanningUpdateProductionOrderPositionEventByIdInput
  | ProductionPlanningUpdateProductionOrderPositionEventByIdDto;

@Injectable()
export class ProductionPlanningFinishProductionProductionOrderPositionEventHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findEventByIdService: ProductionPlanningFindProductionOrderPositionEventByIdService,
    private readonly updateEventByIdService: ProductionPlanningUpdateProductionOrderPositionEventByIdService,
    private readonly findPositionByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
    private readonly getPositionsService: ProductionPlanningGetProductionOrderPositionsService,
    private readonly updatePositionByIdService: ProductionPlanningUpdateProductionOrderPositionByIdService,
    private readonly updateHeaderByIdService: ProductionPlanningUpdateProductionOrderHeaderByIdService,
    private readonly eventRepository: ProductionPlanningDrizzleProductionOrderPositionEventRepository,
    private readonly positionRepository: ProductionPlanningDrizzleProductionOrderPositionRepository,
    private readonly headerRepository: ProductionPlanningDrizzleProductionOrderHeaderRepository,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  /**
   * Finishes an in-progress production event, adapted to catalyst's plain services (no
   * command/query bus) with renamed fields (weight→totalWeight, duration→totalDuration,
   * initialWeight→totalWeight, processedWeight→totalProcessedWeight).
   *
   * 1. BR-PROD-EVENT-001: validates that typeStop=ISSUE carries issueTypeId or non-empty
   *    observations — rejects before any write runs.
   *
   * Steps 2-7 run in ONE transaction: they commit or roll back together. The event row is
   * locked first and must be IN_PROGRESS, so an event cannot be finished twice.
   *
   * 2. Reads the event (resolves position/process server-side, does not trust the client).
   * 3. Closes the event: status=DONE + totalWeight/typeStop/observations/endAt + totalDuration
   *    (seconds, computed server-side).
   * 4. Resolves the header via the position.
   * 5-6. Transitions the position to ON_HOLD and adds the duration and the weight to its
   *    accumulators — totalWeight for INITIAL_WEIGHING_PROCESS_ID, totalProcessedWeight for
   *    PRIMARY_CONDITIONING_PROCESS_ID, none for any other process.
   * 7. Adds the same deltas to the header; cascades it to ON_HOLD if no sibling position
   *    remains IN_PROGRESS.
   *
   * BR-PROD-HEADER-004: the accumulators move through `incrementAccumulators`, a single
   * `SET col = COALESCE(col, 0) + delta` statement per row, so concurrent finishes and event
   * edits never lose a sum. No previous total is read to compute one.
   *
   * `endAt` is persisted as a UTC instant (`toISOString()`), never formatted in the caller's
   * timezone: a zone-less string is stored as if it were UTC and shifts the instant by the
   * caller's offset.
   *
   * @rule BR-PROD-EVENT-001
   * @rule BR-PROD-HEADER-004
   */
  async main(
    payload: FinishProductionPayload,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    this.assertIssueOrFreeFormCause(payload);

    const positionId = await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const options = txHandlerMeta.repositoryOptions;

      // Locked first so two concurrent finishes serialize: the loser sees DONE and is rejected
      // before it writes or accumulates anything.
      const locked = await this.eventRepository.findByIdForUpdate(payload.id, options);
      if (!locked) {
        throw new NotFoundException(
          `ProductionPlanningProductionOrderPositionEvent with id: ${payload.id}, not found`,
        );
      }
      if (locked.status !== ProductionPlanningProductionOrderPositionEventStatusEnum.IN_PROGRESS) {
        throw new BadRequestException('Only an in-progress event can be finished.');
      }

      // 2. Read the event to resolve position/process server-side.
      const event = await this.findEventByIdService.main(payload.id, constraint, txHandlerMeta);

      const eventPositionId = event.productionOrderPositionId;
      const weight = payload.totalWeight ?? event.totalWeight;

      // 3. Close the event. Capture `endAt` once so the same value backs the accumulated
      //    duration cascaded below.
      const endAt = new Date();
      const durationSeconds = event.startAt
        ? Math.max(0, Math.round((endAt.getTime() - new Date(event.startAt).getTime()) / 1000))
        : 0;

      await this.updateEventByIdService.main(
        {
          id: payload.id,
          status: ProductionPlanningProductionOrderPositionEventStatusEnum.DONE,
          totalWeight: weight,
          typeStop: payload.typeStop,
          issueTypeId: payload.issueTypeId ?? undefined,
          observations: payload.observations,
          endAt: endAt.toISOString(),
          totalDuration: durationSeconds,
        },
        constraint,
        txHandlerMeta,
      );

      // 4. Resolve the header via the position.
      const position = await this.findPositionByIdService.main(
        eventPositionId,
        undefined,
        txHandlerMeta,
      );
      const headerId = position.productionOrderHeaderId;
      const deltas = this.buildAccumulatorDeltas(event.processId, weight, durationSeconds);

      // 5-6. Position: ON_HOLD plus the atomic increments.
      await this.updatePositionByIdService.main(
        {
          id: eventPositionId,
          status: ProductionPlanningProductionOrderPositionStatusEnum.ON_HOLD,
        },
        undefined,
        txHandlerMeta,
      );
      await this.positionRepository.incrementAccumulators(eventPositionId, deltas, options);

      // 7. Header: atomic increments, then the ON_HOLD cascade when no sibling is IN_PROGRESS.
      await this.headerRepository.incrementAccumulators(headerId, deltas, options);
      const inProgressSiblings = await this.getPositionsService.main(
        {
          where: {
            productionOrderHeaderId: { eq: headerId },
            status: { eq: ProductionPlanningProductionOrderPositionStatusEnum.IN_PROGRESS },
          },
        },
        undefined,
        txHandlerMeta,
      );
      if (inProgressSiblings.length === 0) {
        await this.updateHeaderByIdService.main(
          { id: headerId, status: ProductionPlanningProductionOrderHeaderStatusEnum.ON_HOLD },
          undefined,
          txHandlerMeta,
        );
      }

      return eventPositionId;
    });

    // Manual emit (not `@EmitEvent`): the positionId is computed INSIDE the transaction, not
    // derivable from an argument or the (unrelated, boolean) return value — so the declarative
    // decorator doesn't fit here. It follows the commit so the live-push refresh never reads
    // pre-finish totals. Same event topic/shape the standard update handler emits, so
    // `ProductionPlanningPositionLivePushSubscriber` (D1) reacts identically regardless of
    // which flow triggered the position change.
    this.eventEmitter.emit('productionPlanning.productionOrderPosition.updated', {
      payload: positionId,
      meta: { timestamp: new Date().toISOString() },
    });

    return true;
  }

  /** Duration always; weight only when present and the process feeds a weight bucket. */
  private buildAccumulatorDeltas(
    processId: string,
    weight: number | undefined | null,
    durationSeconds: number,
  ): ProductionPlanningPositionAccumulatorDeltas {
    const deltas: ProductionPlanningPositionAccumulatorDeltas = { totalDuration: durationSeconds };
    const bucket = WEIGHT_BUCKET_BY_PROCESS[processId];
    if (weight != null && bucket) deltas[bucket] = weight;
    return deltas;
  }

  /**
   * @rule BR-PROD-EVENT-001 — a finalize with typeStop = ISSUE must carry either issueTypeId
   * or non-empty observations.
   */
  private assertIssueOrFreeFormCause(payload: FinishProductionPayload): void {
    if (payload.typeStop !== ProductionPlanningProductionOrderPositionEventTypeStopEnum.ISSUE) {
      return;
    }
    const hasIssueType = payload.issueTypeId != null;
    const hasObservations =
      typeof payload.observations === 'string' && payload.observations.trim().length > 0;
    if (!hasIssueType && !hasObservations) {
      throw new BadRequestException(
        'Cannot finalize event with typeStop = ISSUE without an issue type or non-empty observations.',
      );
    }
  }
}
