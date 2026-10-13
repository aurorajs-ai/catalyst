/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import {
  ProductionPlanningProductionOrderHeader,
  ProductionPlanningUpdateProductionOrderHeaderByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/find/production-planning-find-production-order-header-by-id.service.js';
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from '@app/production-planning/production-order-header/application/update/production-planning-update-production-order-header-by-id.service.js';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateProductionOrderHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateProductionOrderHeaderByIdService,
    private readonly findByIdService: ProductionPlanningFindProductionOrderHeaderByIdService,
  ) {}

  @EmitEvent('productionPlanning.productionOrderHeader.updated')
  @ApplySchema({ schema: ProductionPlanningProductionOrderHeaderFieldSchema, operation: 'update' })
  async main(
    payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionOrderHeader> {
    const productionOrderHeader = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!productionOrderHeader) {
      throw new NotFoundException(
        `ProductionPlanningProductionOrderHeader with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, productionOrderHeader);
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
