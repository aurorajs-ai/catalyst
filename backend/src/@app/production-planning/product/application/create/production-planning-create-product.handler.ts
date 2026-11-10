/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import { ProductionPlanningCreateProductInput, ProductionPlanningProduct } from '@api/graphql.js';
import { ProductionPlanningCreateProductService } from '@app/production-planning/product/application/create/production-planning-create-product.service.js';
import { ProductionPlanningFindProductByIdService } from '@app/production-planning/product/application/find/production-planning-find-product-by-id.service.js';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateProductHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateProductService,
    private readonly findByIdService: ProductionPlanningFindProductByIdService,
  ) {}

  @EmitEvent('productionPlanning.product.created')
  @ApplySchema({ schema: ProductionPlanningProductFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateProductInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProduct> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
