/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningDrizzleAccountProductionOrderPositionRepository } from '@app/production-planning/account-production-order-position/infrastructure/drizzle/production-planning-drizzle-account-production-order-position.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateAccountsProductionOrderPositionsService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleAccountProductionOrderPositionRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ProductionPlanningAccountProductionOrderPosition>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
