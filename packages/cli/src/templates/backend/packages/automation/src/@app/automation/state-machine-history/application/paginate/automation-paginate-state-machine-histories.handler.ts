/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateStateMachineHistoriesService } from '@app/automation/state-machine-history/application/paginate/automation-paginate-state-machine-histories.service.js';
import { AutomationStateMachineHistoryFieldSchema } from '@app/automation/state-machine-history/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateStateMachineHistoriesHandler {
  constructor(private readonly paginateService: AutomationPaginateStateMachineHistoriesService) {}

  @Format(AutomationStateMachineHistoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
