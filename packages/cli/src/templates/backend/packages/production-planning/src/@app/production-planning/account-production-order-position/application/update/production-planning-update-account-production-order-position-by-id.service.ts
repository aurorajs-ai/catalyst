/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { ProductionPlanningUpdateAccountProductionOrderPositionByIdInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleAccountProductionOrderPositionRepository } from '@app/production-planning/account-production-order-position/infrastructure/drizzle/production-planning-drizzle-account-production-order-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningUpdateAccountProductionOrderPositionByIdService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleAccountProductionOrderPositionRepository,
  ) {}

  async main(
    payload: ProductionPlanningUpdateAccountProductionOrderPositionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
