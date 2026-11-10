/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningDrizzleProductionOrderPositionRepository } from '@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ProductionPlanningCreateProductionOrderPositionPayload } from '../production-planning-production-order-position.payload-types.js';

@Injectable()
export class ProductionPlanningCreateProductionOrderPositionService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderPositionRepository,
  ) {}

  async main(
    payload: ProductionPlanningCreateProductionOrderPositionPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
