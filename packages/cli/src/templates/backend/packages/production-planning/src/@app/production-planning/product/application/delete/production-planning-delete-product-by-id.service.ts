/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ProductionPlanningDrizzleProductRepository } from '@app/production-planning/product/infrastructure/drizzle/production-planning-drizzle-product.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDeleteProductByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleProductRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const product = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(product.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
