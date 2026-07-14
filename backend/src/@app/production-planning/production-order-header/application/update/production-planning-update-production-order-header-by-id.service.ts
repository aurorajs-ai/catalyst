/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningUpdateProductionOrderHeaderByIdInput } from '@api/graphql';
import { ProductionPlanningDrizzleProductionOrderHeaderRepository } from '@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningUpdateProductionOrderHeaderByIdService {
  constructor(
    private readonly repository: ProductionPlanningDrizzleProductionOrderHeaderRepository,
  ) {}

  async main(
    payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput,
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
