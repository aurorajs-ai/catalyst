/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningDrizzleProcessRepository } from '@app/production-planning/process/infrastructure/drizzle/production-planning-drizzle-process.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDeleteProcessByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleProcessRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const process = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(process.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
