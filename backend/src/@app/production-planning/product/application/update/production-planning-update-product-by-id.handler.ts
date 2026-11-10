/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import {
  ProductionPlanningProduct,
  ProductionPlanningUpdateProductByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningFindProductByIdService } from '@app/production-planning/product/application/find/production-planning-find-product-by-id.service.js';
import { ProductionPlanningUpdateProductByIdService } from '@app/production-planning/product/application/update/production-planning-update-product-by-id.service.js';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateProductByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateProductByIdService,
    private readonly findByIdService: ProductionPlanningFindProductByIdService,
  ) {}

  @EmitEvent('productionPlanning.product.updated')
  @ApplySchema({ schema: ProductionPlanningProductFieldSchema, operation: 'update' })
  async main(
    payload: ProductionPlanningUpdateProductByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProduct> {
    const product = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!product) {
      throw new NotFoundException(`ProductionPlanningProduct with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, product);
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
