/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import {
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningProductionOrderPositionStatusEnum,
} from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/update/production-planning-update-production-order-header-by-id.service.js';
// Deep leaf import (NOT the aggregate barrel): the position barrel imports handlers that
// import the header barrel back (close/create/delete cascades), so importing the barrel here
// closes a circular require — the class arrives undefined and NestJS crashes at boot with
// "can't resolve dependencies ... at index [2]".
import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/application/get/production-planning-get-production-order-positions.service.js';
import { EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningProvisionProductionOrderHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findByIdService: ProductionPlanningFindProductionOrderHeaderByIdService,
    private readonly updateByIdService: ProductionPlanningUpdateProductionOrderHeaderByIdService,
    private readonly getPositionsService: ProductionPlanningGetProductionOrderPositionsService,
  ) {}

  /**
   * Provisions a header currently in `PENDING`. The target status depends on whether the
   * header has historical positions in `DONE` (a reopened campaign):
   *
   * - No `DONE` position exists → `targetStatus = PROVISIONED` (legacy behavior).
   * - At least one `DONE` position exists (reopened campaign with history) →
   *   `targetStatus = IN_PROGRESS`. The campaign was already started in the past; dropping it
   *   back to `PROVISIONED` would be a semantic regression.
   *
   * `startDate`/`endDate` are preserved in both cases (not touched) — the catalyst `updateById`
   * service is a partial update, so simply omitting the fields is enough (no VO `undefinable`
   * pattern needed, unlike the legacy Sequelize `Aggregate.register(...)` factory).
   *
   * @rule BR-PROD-HEADER-008 — Provision with targetStatus parameterized by historical DONE positions.
   *
   * Emits `productionPlanning.productionOrderHeader.updated` (D3 live push) once the status
   * transition persists — same topic the header update-by-id handler emits, so the D1 live-push
   * subscriber reacts identically regardless of which flow changed the header. `returnInputPayload`
   * carries the header id (`main`'s argument 0), the bare-id convention the hand-written
   * position flows already use; a rejected guard above never reaches the decorator, so it emits
   * nothing.
   */
  @EmitEvent('productionPlanning.productionOrderHeader.updated', { returnInputPayload: true })
  async main(id: string, handlerMeta?: HandlerMeta): Promise<boolean> {
    const header = await this.findByIdService.main(id);

    if (!header) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderHeader with id: ${id}, not found`,
      );
    }

    // Guard: only PENDING headers can be provisioned. Any other status
    // (PROVISIONED/CANCELLED/IN_PROGRESS/ON_HOLD/DONE) is rejected before
    // touching the positions history.
    if (header.status !== ProductionPlanningProductionOrderHeaderStatusEnum.PENDING) {
      throw new BadRequestException('Only PENDING production orders can be provisioned');
    }

    const donePositions = await this.getPositionsService.main({
      where: {
        productionOrderHeaderId: { eq: id },
        status: { eq: ProductionPlanningProductionOrderPositionStatusEnum.DONE },
      },
      limit: 1,
    });

    const targetStatus =
      donePositions.length > 0
        ? ProductionPlanningProductionOrderHeaderStatusEnum.IN_PROGRESS
        : ProductionPlanningProductionOrderHeaderStatusEnum.PROVISIONED;

    await this.updateByIdService.main({ id, status: targetStatus }, undefined, handlerMeta);

    return true;
  }
}
