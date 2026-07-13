/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningCreateProductionOrderHeaderInput } from '@api/graphql';
import { ProductionPlanningDrizzleProductionOrderHeaderRepository } from '@app/production-planning/production-order-header';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningCreateProductionOrderHeaderService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderHeaderRepository,
  ) {}

  async main(
    payload: ProductionPlanningCreateProductionOrderHeaderInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
