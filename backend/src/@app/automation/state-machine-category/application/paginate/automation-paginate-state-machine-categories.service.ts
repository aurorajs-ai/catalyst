/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineCategory } from '@api/graphql.js';
import { AutomationDrizzleStateMachineCategoryRepository } from '@app/automation/state-machine-category/infrastructure/drizzle/automation-drizzle-state-machine-category.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateStateMachineCategoriesService {
  constructor(private readonly repository: AutomationDrizzleStateMachineCategoryRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<AutomationStateMachineCategory>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
