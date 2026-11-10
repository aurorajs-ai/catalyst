/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionInput,
  ProductionPlanningProductionOrderHeaderStatusEnum,
  ProductionPlanningProductionOrderPosition,
  ProductionPlanningProductionOrderPositionStatusEnum,
} from '@api/graphql.js';
// Deep leaf imports (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require (header <-> position <-> position-event), leaving the
// class undefined at decoration time and crashing NestJS DI at boot.
import { ProductionPlanningFindProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/update/production-planning-update-production-order-header-by-id.service.js';
import { ProductionPlanningCreateProductionOrderPositionService } from '@app/production-planning/production-order-position/application/create/production-planning-create-production-order-position.service.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateProductionOrderPositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateProductionOrderPositionService,
    private readonly findByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
    private readonly findHeaderByIdService: ProductionPlanningFindProductionOrderHeaderByIdService,
    private readonly updateHeaderByIdService: ProductionPlanningUpdateProductionOrderHeaderByIdService,
  ) {}

  /**
   * Creates a position applying two invariants over the associated header (ported from the
   * legacy hand-customized create handler):
   *
   * 1. **CANCELLED guard**: if `header.status === CANCELLED`, the operation is rejected with
   *    `400 BadRequest` BEFORE anything persists — a cancelled campaign admits no mutations.
   * 2. **Reopen cascade**: if `header.status === DONE` before the creation, the header is
   *    updated to `status = PENDING` + `endDate = null` after creating the position.
   *    `startDate`, `totalDuration`, `totalWeight` and `totalProcessedWeight` are preserved
   *    (history kept). The later `PENDING → IN_PROGRESS` transition is triggered by
   *    BR-PROD-HEADER-001 when the first event of the re-added position is created.
   *
   * The position is always created with `status = PENDING` (server-forced, regardless of the
   * client-provided value). Other header states (`PENDING`, `PROVISIONED`, `IN_PROGRESS`,
   * `ON_HOLD`) trigger no cascade.
   *
   * @rule BR-PROD-HEADER-006 — Re-apertura del header al crear position sobre campaña DONE + guard CANCELLED en creación.
   */
  @EmitEvent('productionPlanning.productionOrderPosition.created')
  @ApplySchema({
    schema: ProductionPlanningProductionOrderPositionFieldSchema,
    operation: 'create',
  })
  async main(
    payload: ProductionPlanningCreateProductionOrderPositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPosition> {
    const header = await this.findHeaderByIdService.main(payload.productionOrderHeaderId);

    if (header?.status === ProductionPlanningProductionOrderHeaderStatusEnum.CANCELLED) {
      throw new BadRequestException('No se permite crear lotes sobre una campaña cancelada');
    }

    await this.createService.main(
      {
        ...payload,
        status: ProductionPlanningProductionOrderPositionStatusEnum.PENDING,
      },
      handlerMeta,
    );

    if (header?.status === ProductionPlanningProductionOrderHeaderStatusEnum.DONE) {
      await this.updateHeaderByIdService.main(
        {
          id: header.id,
          status: ProductionPlanningProductionOrderHeaderStatusEnum.PENDING,
          endDate: null,
        },
        undefined,
        undefined,
      );
    }

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
