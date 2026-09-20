/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningDrizzleProductionOrderHeaderRepository } from '@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ProductionPlanningUpdateProductionOrderHeaderByIdPayload } from '../production-planning-production-order-header.payload-types.js';

@Injectable()
export class ProductionPlanningUpdateProductionOrderHeaderByIdService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderHeaderRepository,
  ) {}

  async main(
    payload: ProductionPlanningUpdateProductionOrderHeaderByIdPayload,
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
