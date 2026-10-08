/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { ProductionPlanningDrizzleProductionOrderPositionEventRepository } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ProductionPlanningCreateProductionOrderPositionEventPayload } from '../production-planning-production-order-position-event.payload-types.js';

@Injectable()
export class ProductionPlanningCreateProductionOrderPositionEventService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderPositionEventRepository,
  ) {}

  async main(
    payload: ProductionPlanningCreateProductionOrderPositionEventPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
