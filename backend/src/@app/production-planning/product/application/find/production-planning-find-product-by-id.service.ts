/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql.js';
import { ProductionPlanningDrizzleProductRepository } from '@app/production-planning/product/infrastructure/drizzle/production-planning-drizzle-product.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleProductRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProduct> {
    const product = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return product;
  }
}
