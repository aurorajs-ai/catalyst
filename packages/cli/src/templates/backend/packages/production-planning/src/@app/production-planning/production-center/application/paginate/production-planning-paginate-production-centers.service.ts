/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql.js';
import { ProductionPlanningDrizzleProductionCenterRepository } from '@app/production-planning/production-center/infrastructure/drizzle/production-planning-drizzle-production-center.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateProductionCentersService {
  constructor(private readonly repository: ProductionPlanningDrizzleProductionCenterRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ProductionPlanningProductionCenter>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
