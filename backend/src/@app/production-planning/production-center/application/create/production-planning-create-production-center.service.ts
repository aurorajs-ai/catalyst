/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningCreateProductionCenterInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleProductionCenterRepository } from '@app/production-planning/production-center/infrastructure/drizzle/production-planning-drizzle-production-center.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningCreateProductionCenterService {
  constructor(private readonly repository: ProductionPlanningDrizzleProductionCenterRepository) {}

  async main(
    payload: ProductionPlanningCreateProductionCenterInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
