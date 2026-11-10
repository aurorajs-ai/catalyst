/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql.js';
import { ProductionPlanningDrizzleProcessRepository } from '@app/production-planning/process/infrastructure/drizzle/production-planning-drizzle-process.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindProcessByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleProcessRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningProcess> {
    const process = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return process;
  }
}
