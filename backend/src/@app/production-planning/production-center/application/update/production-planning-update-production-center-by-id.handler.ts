/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import {
  ProductionPlanningProductionCenter,
  ProductionPlanningUpdateProductionCenterByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningFindProductionCenterByIdService } from '@app/production-planning/production-center/application/find/production-planning-find-production-center-by-id.service.js';
import { ProductionPlanningUpdateProductionCenterByIdService } from '@app/production-planning/production-center/application/update/production-planning-update-production-center-by-id.service.js';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateProductionCenterByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateProductionCenterByIdService,
    private readonly findByIdService: ProductionPlanningFindProductionCenterByIdService,
  ) {}

  @EmitEvent('productionPlanning.productionCenter.updated')
  @ApplySchema({ schema: ProductionPlanningProductionCenterFieldSchema, operation: 'update' })
  async main(
    payload: ProductionPlanningUpdateProductionCenterByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionCenter> {
    const productionCenter = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!productionCenter) {
      throw new NotFoundException(
        `ProductionPlanningProductionCenter with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, productionCenter);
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
