/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import {
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningProductionOrderPositionEvent,
  ProductionPlanningProductionOrderPositionEventStatusEnum,
  ProductionPlanningProductionOrderPositionStatusEnum,
} from '@api/graphql.js';
// Deep leaf imports (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require (header <-> position <-> position-event), leaving the
// class undefined at decoration time and crashing NestJS DI at boot.
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/update/production-planning-update-production-order-header-by-id.service.js';
import { ProductionPlanningDeleteProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/delete/production-planning-delete-production-order-position-event-by-id.service.js';
import { ProductionPlanningFindProductionOrderPositionEventByIdService } from '@app/production-planning/production-order-position-event/application/find/production-planning-find-production-order-position-event-by-id.service.js';
import { ProductionPlanningGetProductionOrderPositionEventsService } from '@app/production-planning/production-order-position-event/application/get/production-planning-get-production-order-position-events.service.js';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain/index.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/application/get/production-planning-get-production-order-positions.service.js';
import { ProductionPlanningUpdateProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/update/production-planning-update-production-order-position-by-id.service.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteProductionOrderPositionEventByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteProductionOrderPositionEventByIdService,
    private readonly findByIdService: ProductionPlanningFindProductionOrderPositionEventByIdService,
    private readonly getEventsService: ProductionPlanningGetProductionOrderPositionEventsService,
    private readonly findPositionByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
    private readonly getPositionsService: ProductionPlanningGetProductionOrderPositionsService,
    private readonly updatePositionByIdService: ProductionPlanningUpdateProductionOrderPositionByIdService,
    private readonly updateHeaderByIdService: ProductionPlanningUpdateProductionOrderHeaderByIdService,
  ) {}

  /**
   * Deletes an event and applies the revert cascade (ported from the legacy hand-customized
   * delete handler):
   *
   * - Guard: only `IN_PROGRESS` events are deletable. Deleting a `DONE` event would require
   *   reverting accumulated duration/weights (BR-PROD-HEADER-004 / BR-PROD-POSITION-001
   *   territory), out of scope.
   * - If the deleted event was the last live event of its position, the position reverts to
   *   `PENDING` and `position.startDate` is cleared.
   * - If, after that transition, no sibling position of the parent header remains outside
   *   `PENDING`, the header reverts to `PENDING` and `header.startDate` is cleared.
   *
   * Legacy future-proofing note: the legacy sibling filter used
   * `status NOT IN (PENDING, 'CANCELLED')` — `CANCELLED` is not a valid value of the position
   * status enum today; catalyst uses `status: { ne: PENDING }` (identical semantics against
   * the current enum, and a Postgres enum column would reject the phantom value anyway).
   *
   * Emits `productionPlanning.productionOrderPosition.updated` manually when the position
   * reverts (Drizzle service call bypasses the `@EmitEvent`-decorated standard update handler)
   * so the D1 live-push subscriber refreshes every connected dashboard. Steps 5-7 (including
   * the early return taken when an active sibling remains) run inside try/finally (D4) so the
   * emit ALWAYS follows the header revert — never fires while it is still stale — even when the
   * header update rejects (the position revert above is already persisted).
   *
   * @rule BR-PROD-HEADER-002 — Revert por borrado del último evento (cascada al header).
   * @rule BR-PROD-POSITION-004 — Reset de position.startDate al borrar el último evento (regla hermana).
   */
  @EmitEvent('productionPlanning.productionOrderPositionEvent.deleted')
  @Format(ProductionPlanningProductionOrderPositionEventFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent> {
    // 1. Load the event (deterministic 404 when missing).
    const productionOrderPositionEvent = await this.findByIdService.main(
      id,
      constraint,
      handlerMeta,
    );

    if (!productionOrderPositionEvent) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderPositionEvent with id: ${id}, not found`,
      );
    }

    // 2. Guard: only IN_PROGRESS events are deletable.
    if (
      productionOrderPositionEvent.status !==
      ProductionPlanningProductionOrderPositionEventStatusEnum.IN_PROGRESS
    ) {
      throw new BadRequestException(
        'Cannot delete a finalized production order position event; only events in IN_PROGRESS state are removable.',
      );
    }

    // 3. Soft-delete the event.
    await this.deleteByIdService.main(id, constraint, handlerMeta);

    // 4. Position-level cascade: if no live events remain on the position, revert the
    //    position to PENDING and clear startDate (the paranoid filter already excludes the
    //    just-deleted event).
    const positionId = productionOrderPositionEvent.productionOrderPositionId;
    const remainingEvents = await this.getEventsService.main({
      where: { productionOrderPositionId: { eq: positionId } },
    });

    if (remainingEvents.length > 0) {
      return productionOrderPositionEvent;
    }

    await this.updatePositionByIdService.main(
      {
        id: positionId,
        status: ProductionPlanningProductionOrderPositionStatusEnum.PENDING,
        startDate: null,
      },
      undefined,
      undefined,
    );

    // Steps 5-7 (including the early return taken when an active sibling remains) run inside
    // try/finally so the emit ALWAYS follows the header revert below — never reordered ahead of
    // it — even when the header update rejects.
    try {
      // 5. Header-level cascade: load the position to resolve its header.
      const position = await this.findPositionByIdService.main(positionId);
      const headerId = position.productionOrderHeaderId;

      // 6. Look for sibling positions of this header outside PENDING. The position we just
      //    reverted is filtered out naturally because it is now PENDING.
      const activeSiblings = await this.getPositionsService.main({
        where: {
          productionOrderHeaderId: { eq: headerId },
          status: { ne: ProductionPlanningProductionOrderPositionStatusEnum.PENDING },
        },
      });

      if (activeSiblings.length > 0) {
        return productionOrderPositionEvent;
      }

      // 7. Every sibling is back to PENDING: revert the header and clear startDate.
      //    Read-modify-write without a lock is acceptable: production runs at low concurrency.
      await this.updateHeaderByIdService.main(
        {
          id: headerId,
          status: ProductionPlanningProductionOrderHeaderStatusEnum.PENDING,
          startDate: null,
        },
        undefined,
        undefined,
      );

      return productionOrderPositionEvent;
    } finally {
      this.eventEmitter.emit('productionPlanning.productionOrderPosition.updated', {
        payload: positionId,
        meta: { timestamp: new Date().toISOString() },
      });
    }
  }
}
