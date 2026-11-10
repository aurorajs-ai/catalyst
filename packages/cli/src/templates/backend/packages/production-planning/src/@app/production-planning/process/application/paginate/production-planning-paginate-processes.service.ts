/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql.js';
import { ProductionPlanningDrizzleProcessRepository } from '@app/production-planning/process/infrastructure/drizzle/production-planning-drizzle-process.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateProcessesService {
  constructor(private readonly repository: ProductionPlanningDrizzleProcessRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ProductionPlanningProcess>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
