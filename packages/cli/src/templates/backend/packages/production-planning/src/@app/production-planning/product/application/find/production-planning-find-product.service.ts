/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql.js';
import { ProductionPlanningDrizzleProductRepository } from '@app/production-planning/product/infrastructure/drizzle/production-planning-drizzle-product.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductService {
  constructor(private readonly repository: ProductionPlanningDrizzleProductRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProduct> {
    const product = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return product;
  }
}
