/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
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
import { ProductionPlanningFindProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/update/production-planning-update-production-order-header-by-id.service.js';
import { ProductionPlanningFindProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/find/production-planning-find-production-order-position-event-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.service.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/application/get/production-planning-get-production-order-positions.service.js';
import { ProductionPlanningUpdateProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/update/production-planning-update-production-order-position-by-id.service.js';
import {
  INITIAL_WEIGHING_PROCESS_ID,
  PRIMARY_CONDITIONING_PROCESS_ID,
} from '@app/production-planning/shared/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import dayjs from 'dayjs';
import timezonePlugin from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';

dayjs.extend(utc);
dayjs.extend(timezonePlugin);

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
    private readonly findHeaderByIdService: ProductionPlanningFindProductionOrderHeaderByIdService,
    private readonly updateHeaderByIdService: ProductionPlanningUpdateProductionOrderHeaderByIdService,
  ) {}

  /**
   * Finishes an in-progress production event. Ported from legacy 7-step flow, adapted to
   * catalyst's plain services (no command/query bus) and renamed fields (weight→totalWeight,
   * duration→totalDuration, initialWeight→totalWeight, processedWeight→totalProcessedWeight).
   *
   * 1. BR-PROD-EVENT-001: validates that typeStop=ISSUE carries issueTypeId or non-empty
   *    observations — rejects before any cascade runs.
   * 2. Reads the event (resolves position/process server-side, does not trust the client).
   * 3. Closes the event: status=DONE + totalWeight/typeStop/observations/endAt + totalDuration
   *    (seconds, computed server-side).
   * 4. Resolves the header via the position.
   * 5-6. Accumulates weight into position.totalWeight or .totalProcessedWeight depending on
   *    whether processId is INITIAL_WEIGHING_PROCESS_ID or PRIMARY_CONDITIONING_PROCESS_ID;
   *    transitions the position to ON_HOLD; sums totalDuration.
   * 7. Repeats the accumulation at header level (totalWeight/totalProcessedWeight,
   *    totalDuration); cascades to ON_HOLD if no sibling position remains IN_PROGRESS.
   *
   * TODO (non-atomicity, ported as-is — not a goal of this migration): steps 5-7 are
   * read-modify-write increments, not atomic. Two events finishing in parallel on different
   * positions of the same header can lose kilos (last writer wins). A future improvement is an
   * atomic increment at the repository layer.
   *
   * Timezone gotcha (ported verbatim): `endAt` is formatted WITHOUT a trailing `Z` in the
   * caller's timezone before being persisted, because Aurora's timestamp VO resolves
   * `applyTimezone` via `dayjs.tz(value, applyTimezone)` — which reinterprets the string as if
   * it were ALREADY in that timezone. Passing an ISO string with `Z` (UTC) would double-apply
   * the offset.
   *
   * @rule BR-PROD-EVENT-001
   */
  async main(
    payload: FinishProductionPayload,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    this.assertIssueOrFreeFormCause(payload);

    // 1-2. Read the event to resolve position/process server-side.
    const event = await this.findEventByIdService.main(payload.id, constraint, handlerMeta);

    const positionId = event.productionOrderPositionId;
    const processId = event.processId;
    const weight = payload.totalWeight ?? event.totalWeight;

    // 3. Close the event. Capture `endAt` once so the same value backs the accumulated
    //    duration cascaded below.
    const endAt = new Date();
    const timezone = handlerMeta?.timezone;
    const endAtForCommand = timezone
      ? dayjs(endAt).tz(timezone).format('YYYY-MM-DD HH:mm:ss')
      : endAt.toISOString();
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
        endAt: endAtForCommand,
        totalDuration: durationSeconds,
      },
      constraint,
      handlerMeta,
    );

    // 4. Resolve the header via the position.
    const position = await this.findPositionByIdService.main(positionId);
    const headerId = position.productionOrderHeaderId;

    // 5-6. Transition the position to ON_HOLD, accumulate the weight, sum the duration.
    await this.updatePositionByIdService.main(
      {
        id: positionId,
        status: ProductionPlanningProductionOrderPositionStatusEnum.ON_HOLD,
        ...this.buildPositionWeightPayload(processId, weight, position),
        // TODO: replace this read-modify-write sum with an atomic-sum API once available.
        totalDuration: (position.totalDuration ?? 0) + durationSeconds,
      },
      undefined,
      undefined,
    );

    // 7. Read the header, check for IN_PROGRESS siblings, and accumulate/cascade. Wrapped in
    //    try/finally (D4) so the emit ALWAYS follows this header cascade — never fires while it
    //    is still stale — even when the header update rejects (the event + position changes
    //    above already persisted).
    try {
      const header = await this.findHeaderByIdService.main(headerId);

      const inProgressSiblings = await this.getPositionsService.main({
        where: {
          productionOrderHeaderId: { eq: headerId },
          status: { eq: ProductionPlanningProductionOrderPositionStatusEnum.IN_PROGRESS },
        },
      });

      await this.updateHeaderByIdService.main(
        {
          id: headerId,
          ...this.buildHeaderWeightPayload(processId, weight, header),
          // TODO: replace this read-modify-write sum with an atomic-sum API once available.
          totalDuration: (header.totalDuration ?? 0) + durationSeconds,
          ...(inProgressSiblings.length === 0
            ? { status: ProductionPlanningProductionOrderHeaderStatusEnum.ON_HOLD }
            : {}),
        },
        undefined,
        undefined,
      );

      return true;
    } finally {
      // Manual emit (not `@EmitEvent`): the positionId is computed INSIDE main(), not derivable
      // from an argument or the (unrelated, boolean) return value — so the declarative decorator
      // doesn't fit here. Same event topic/shape the standard update handler emits, so
      // `ProductionPlanningPositionLivePushSubscriber` (D1) reacts identically regardless of
      // which flow triggered the position change.
      this.eventEmitter.emit('productionPlanning.productionOrderPosition.updated', {
        payload: positionId,
        meta: { timestamp: new Date().toISOString() },
      });
    }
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

  private buildPositionWeightPayload(
    processId: string,
    weight: number | undefined | null,
    position: { totalWeight?: number | null; totalProcessedWeight?: number | null },
  ): { totalWeight: number } | { totalProcessedWeight: number } | Record<string, never> {
    if (weight == null) return {};
    // TODO: replace these read-modify-write sums with an atomic-sum API once available.
    if (processId === INITIAL_WEIGHING_PROCESS_ID) {
      return { totalWeight: (position.totalWeight ?? 0) + weight };
    }
    if (processId === PRIMARY_CONDITIONING_PROCESS_ID) {
      return { totalProcessedWeight: (position.totalProcessedWeight ?? 0) + weight };
    }
    return {};
  }

  private buildHeaderWeightPayload(
    processId: string,
    weight: number | undefined | null,
    header: { totalWeight?: number | null; totalProcessedWeight?: number | null },
  ): { totalWeight: number } | { totalProcessedWeight: number } | Record<string, never> {
    if (weight == null) return {};
    // TODO: replace these read-modify-write sums with an atomic-sum API once available.
    if (processId === INITIAL_WEIGHING_PROCESS_ID) {
      return { totalWeight: (header.totalWeight ?? 0) + weight };
    }
    if (processId === PRIMARY_CONDITIONING_PROCESS_ID) {
      return { totalProcessedWeight: (header.totalProcessedWeight ?? 0) + weight };
    }
    return {};
  }
}
