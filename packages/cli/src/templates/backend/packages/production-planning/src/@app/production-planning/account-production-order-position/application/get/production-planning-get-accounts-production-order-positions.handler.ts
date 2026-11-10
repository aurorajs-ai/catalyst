/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningGetAccountsProductionOrderPositionsService } from '@app/production-planning/account-production-order-position/application/get/production-planning-get-accounts-production-order-positions.service.js';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetAccountsProductionOrderPositionsHandler {
  constructor(
    private readonly getService: ProductionPlanningGetAccountsProductionOrderPositionsService,
  ) {}

  @Format(ProductionPlanningAccountProductionOrderPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
