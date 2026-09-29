/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateStateMachineCategoriesService } from '@app/tools/state-machine-category/application/paginate/tools-paginate-state-machine-categories.service.js';
import { ToolsStateMachineCategoryFieldSchema } from '@app/tools/state-machine-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateStateMachineCategoriesHandler {
  constructor(private readonly paginateService: ToolsPaginateStateMachineCategoriesService) {}

  @Format(ToolsStateMachineCategoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
