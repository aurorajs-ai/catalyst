/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateStateMachineCategoriesService } from '@app/automation/state-machine-category/application/paginate/automation-paginate-state-machine-categories.service.js';
import { AutomationStateMachineCategoryFieldSchema } from '@app/automation/state-machine-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateStateMachineCategoriesHandler {
  constructor(private readonly paginateService: AutomationPaginateStateMachineCategoriesService) {}

  @Format(AutomationStateMachineCategoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
