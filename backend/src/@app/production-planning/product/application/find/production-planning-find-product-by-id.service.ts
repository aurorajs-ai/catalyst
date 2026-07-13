/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql';
import { ProductionPlanningDrizzleProductRepository } from '@app/production-planning/product';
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
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
