/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql.js';
import { ProductionPlanningDrizzleProductionCenterRepository } from '@app/production-planning/production-center/infrastructure/drizzle/production-planning-drizzle-production-center.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProductionCenterService {
  constructor(private readonly repository: ProductionPlanningDrizzleProductionCenterRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProductionCenter> {
    const productionCenter = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return productionCenter;
  }
}
