/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ProductionPlanningCreateProductInput, ProductionPlanningProduct } from '@api/graphql';
import {
  ProductionPlanningCreateProductService,
  ProductionPlanningFindProductByIdService,
} from '@app/production-planning/product';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain';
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
  @ApplySchema(ProductionPlanningProductFieldSchema)
  async main(
    payload: ProductionPlanningCreateProductInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProduct> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
