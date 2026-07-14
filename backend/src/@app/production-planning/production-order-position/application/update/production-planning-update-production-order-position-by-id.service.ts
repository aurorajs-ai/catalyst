/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningUpdateProductionOrderPositionByIdInput } from '@api/graphql';
import { ProductionPlanningDrizzleProductionOrderPositionRepository } from '@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningUpdateProductionOrderPositionByIdService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderPositionRepository,
  ) {}

  async main(
    payload: ProductionPlanningUpdateProductionOrderPositionByIdInput,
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
