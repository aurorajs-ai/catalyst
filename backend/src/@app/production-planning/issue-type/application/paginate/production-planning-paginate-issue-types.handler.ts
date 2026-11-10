/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateIssueTypesService } from '@app/production-planning/issue-type/application/paginate/production-planning-paginate-issue-types.service.js';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateIssueTypesHandler {
  constructor(private readonly paginateService: ProductionPlanningPaginateIssueTypesService) {}

  @Format(ProductionPlanningIssueTypeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
