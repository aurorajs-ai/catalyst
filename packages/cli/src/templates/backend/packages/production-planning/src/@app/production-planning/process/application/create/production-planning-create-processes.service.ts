/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningCreateProcessInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleProcessRepository } from '@app/production-planning/process/infrastructure/drizzle/production-planning-drizzle-process.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningCreateProcessesService {
  constructor(private readonly repository: ProductionPlanningDrizzleProcessRepository) {}

  async main(
    payload: ProductionPlanningCreateProcessInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
