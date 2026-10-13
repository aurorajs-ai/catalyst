/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateAccountsProductionOrderPositionsService } from '@app/production-planning/account-production-order-position/application/paginate/production-planning-paginate-accounts-production-order-positions.service.js';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateAccountsProductionOrderPositionsHandler {
  constructor(
    private readonly paginateService: ProductionPlanningPaginateAccountsProductionOrderPositionsService,
  ) {}

  @Format(ProductionPlanningAccountProductionOrderPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
