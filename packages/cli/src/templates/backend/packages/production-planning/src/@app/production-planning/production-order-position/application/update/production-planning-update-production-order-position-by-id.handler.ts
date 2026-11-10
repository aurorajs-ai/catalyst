/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningProductionOrderPosition,
  ProductionPlanningUpdateProductionOrderPositionByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/find/production-planning-find-production-order-position-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderPositionByIdService } from '@app/production-planning/production-order-position/application/update/production-planning-update-production-order-position-by-id.service.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateProductionOrderPositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateProductionOrderPositionByIdService,
    private readonly findByIdService: ProductionPlanningFindProductionOrderPositionByIdService,
  ) {}

  @EmitEvent('productionPlanning.productionOrderPosition.updated')
  @ApplySchema({
    schema: ProductionPlanningProductionOrderPositionFieldSchema,
    operation: 'update',
  })
  async main(
    payload: ProductionPlanningUpdateProductionOrderPositionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderPosition> {
    const productionOrderPosition = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!productionOrderPosition) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderPosition with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, productionOrderPosition);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
