/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { ProductionPlanningCreateAccountProductionOrderPositionInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleAccountProductionOrderPositionRepository } from '@app/production-planning/account-production-order-position/infrastructure/drizzle/production-planning-drizzle-account-production-order-position.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningCreateAccountsProductionOrderPositionsService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleAccountProductionOrderPositionRepository,
  ) {}

  async main(
    payload: ProductionPlanningCreateAccountProductionOrderPositionInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
