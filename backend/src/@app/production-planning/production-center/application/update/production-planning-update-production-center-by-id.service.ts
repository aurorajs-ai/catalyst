/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import { ProductionPlanningUpdateProductionCenterByIdInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleProductionCenterRepository } from '@app/production-planning/production-center/infrastructure/drizzle/production-planning-drizzle-production-center.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningUpdateProductionCenterByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleProductionCenterRepository) {}

  async main(
    payload: ProductionPlanningUpdateProductionCenterByIdInput,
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
