/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategory } from '@api/graphql.js';
import { ToolsDrizzleStateMachineCategoryRepository } from '@app/tools/state-machine-category/infrastructure/drizzle/tools-drizzle-state-machine-category.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateStateMachineCategoriesService {
  constructor(private readonly repository: ToolsDrizzleStateMachineCategoryRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ToolsStateMachineCategory>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
