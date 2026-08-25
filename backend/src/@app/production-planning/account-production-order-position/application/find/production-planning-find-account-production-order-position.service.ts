/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql';
import { ProductionPlanningDrizzleAccountProductionOrderPositionRepository } from '@app/production-planning/account-production-order-position/infrastructure/drizzle/production-planning-drizzle-account-production-order-position.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindAccountProductionOrderPositionService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleAccountProductionOrderPositionRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    const accountProductionOrderPosition = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return accountProductionOrderPosition;
  }
}
