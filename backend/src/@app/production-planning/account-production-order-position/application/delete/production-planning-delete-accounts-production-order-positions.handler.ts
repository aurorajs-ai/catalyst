/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql';
import {
  ProductionPlanningDeleteAccountsProductionOrderPositionsService,
  ProductionPlanningGetAccountsProductionOrderPositionsService,
} from '@app/production-planning/account-production-order-position';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteAccountsProductionOrderPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ProductionPlanningDeleteAccountsProductionOrderPositionsService,
    private readonly getService: ProductionPlanningGetAccountsProductionOrderPositionsService,
  ) {}

  @EmitEvent('productionPlanning.accountProductionOrderPosition.deleted')
  @Format(ProductionPlanningAccountProductionOrderPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition[]> {
    const accountsProductionOrderPositions = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return accountsProductionOrderPositions;
  }
}
