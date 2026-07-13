/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningCreateProductionOrderPositionInput } from '@api/graphql';
import { ProductionPlanningDrizzleProductionOrderPositionRepository } from '@app/production-planning/production-order-position';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningCreateProductionOrderPositionsService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderPositionRepository,
  ) {}

  async main(
    payload: ProductionPlanningCreateProductionOrderPositionInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
