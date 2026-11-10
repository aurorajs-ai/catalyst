/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { ProductionPlanningDrizzleProductionOrderPositionEventRepository } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdPayload } from '../production-planning-production-order-position-event.payload-types.js';

@Injectable()
export class ProductionPlanningUpdateProductionOrderPositionEventByIdService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderPositionEventRepository,
  ) {}

  async main(
    payload: ProductionPlanningUpdateProductionOrderPositionEventByIdPayload,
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
