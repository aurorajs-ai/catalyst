/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ProductionPlanningPaginateProcessesService } from '@app/production-planning/process/application/paginate/production-planning-paginate-processes.service';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateProcessesHandler {
  constructor(private readonly paginateService: ProductionPlanningPaginateProcessesService) {}

  @Format(ProductionPlanningProcessFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
