/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql.js';
import { ProductionPlanningFindProductByIdService } from '@app/production-planning/product/application/find/production-planning-find-product-by-id.service.js';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductByIdHandler {
  constructor(private readonly findByIdService: ProductionPlanningFindProductByIdService) {}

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

    return product;
  }
}
