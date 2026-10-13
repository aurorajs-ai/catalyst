/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql.js';
import { ProductionPlanningGetProductsService } from '@app/production-planning/product/application/get/production-planning-get-products.service.js';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetProductsHandler {
  constructor(private readonly getService: ProductionPlanningGetProductsService) {}

  @Format(ProductionPlanningProductFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProduct[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
