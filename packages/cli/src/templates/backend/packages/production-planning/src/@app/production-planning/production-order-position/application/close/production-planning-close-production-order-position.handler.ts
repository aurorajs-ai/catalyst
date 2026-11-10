/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningProductionOrderPositionStatusEnum,
} from '@api/graphql.js';
// Deep leaf imports (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require (header <-> position <-> position-event), leaving the
// class undefined at decoration time and crashing NestJS DI at boot.
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/update/production-planning-update-production-order-header-by-id.service.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/application/get/production-planning-get-production-order-positions.service.js';
import { ProductionPlanningUpdateProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/update/production-planning-update-production-order-position-by-id.service.js';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCloseProductionOrderPositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findPositionByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
    private readonly getPositionsService: ProductionPlanningGetProductionOrderPositionsService,
    private readonly updatePositionByIdService: ProductionPlanningUpdateProductionOrderPositionByIdService,
    private readonly updateHeaderByIdService: ProductionPlanningUpdateProductionOrderHeaderByIdService,
  ) {}

  /**
   * Manually closes a position from admin: transition to DONE + endDate stamp. If, after the
   * transition, every sibling position of the header is in a terminal state (NOT in PENDING,
   * IN_PROGRESS, ON_HOLD), cascades to the header: status DONE + endDate (always overwritten).
   *
   * Strict guard: closing is only allowed from ON_HOLD.
   *
   * Emits `productionPlanning.productionOrderPosition.updated` manually (bare position id, not
   * via `@EmitEvent` — this handler calls the Drizzle service directly, bypassing the standard
   * `@EmitEvent`-decorated update handler) so `ProductionPlanningPositionLivePushSubscriber`
   * (D1) re-pushes every connected dashboard. Emitted in a `finally` AFTER the sibling
   * check/header cascade (D4), covering the early return taken when active siblings remain, so
   * exactly one emit happens on every path that updated the position, and the live-push refresh
   * re-query never reads a stale (pre-cascade) header.
   *
   * @rule BR-PROD-POSITION-005 — Manual close of the position (ON_HOLD → DONE).
   * @rule BR-PROD-HEADER-005 — Cascade of DONE to the header when the last position closes.
   */
  async main(id: string): Promise<boolean> {
    // 1. Load the position. If not found, surface 404.
    const position = await this.findPositionByIdService.main(id);

    if (!position) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderPosition with id: ${id}, not found`,
      );
    }

    // 2. Guard: only ON_HOLD positions are closable. Any other state
    //    (PENDING/IN_PROGRESS/DONE) is rejected.
    if (position.status !== ProductionPlanningProductionOrderPositionStatusEnum.ON_HOLD) {
      throw new BadRequestException('Solo se puede cerrar un lote en estado ON_HOLD.');
    }

    const closedAt = new Date().toISOString();

    // 3. Transition the position to DONE and stamp endDate.
    await this.updatePositionByIdService.main(
      {
        id,
        status: ProductionPlanningProductionOrderPositionStatusEnum.DONE,
        endDate: closedAt,
      },
      undefined,
      undefined,
    );

    // Steps 4-5 (including the early return) run inside try/finally so the emit ALWAYS follows
    // the sibling check / header cascade — never reordered ahead of it — even when the header
    // update rejects (the position change above is already persisted).
    try {
      // 4. Look for sibling positions of the parent header still in a non-terminal state. The
      //    just-closed position is excluded by id to avoid a race where the update above is not
      //    yet visible to the query layer.
      const activeSiblings = await this.getPositionsService.main({
        where: {
          productionOrderHeaderId: { eq: position.productionOrderHeaderId },
          id: { ne: id },
          status: {
            in: [
              ProductionPlanningProductionOrderPositionStatusEnum.PENDING,
              ProductionPlanningProductionOrderPositionStatusEnum.IN_PROGRESS,
              ProductionPlanningProductionOrderPositionStatusEnum.ON_HOLD,
            ],
          },
        },
      });

      if (activeSiblings.length > 0) {
        return true;
      }

      // 5. Cascade: every sibling is terminal. Close the header too. `endDate` is overwritten
      //    unconditionally: closure of the last position is the real "end" of the campaign even
      //    if the field had a previous value.
      await this.updateHeaderByIdService.main(
        {
          id: position.productionOrderHeaderId,
          status: ProductionPlanningProductionOrderHeaderStatusEnum.DONE,
          endDate: closedAt,
        },
        undefined,
        undefined,
      );

      return true;
    } finally {
      this.eventEmitter.emit('productionPlanning.productionOrderPosition.updated', {
        payload: id,
        meta: { timestamp: new Date().toISOString() },
      });
    }
  }
}
