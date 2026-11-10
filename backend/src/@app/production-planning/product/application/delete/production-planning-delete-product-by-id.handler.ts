/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql.js';
import { ProductionPlanningDeleteProductByIdService } from '@app/production-planning/product/application/delete/production-planning-delete-product-by-id.service.js';
import { ProductionPlanningFindProductByIdService } from '@app/production-planning/product/application/find/production-planning-find-product-by-id.service.js';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteProductByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteProductByIdService,
    private readonly findByIdService: ProductionPlanningFindProductByIdService,
  ) {}

  @EmitEvent('productionPlanning.product.deleted')
  @Format(ProductionPlanningProductFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProduct> {
    const product = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!product) {
      throw new NotFoundException(`ProductionPlanningProduct with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return product;
  }
}
