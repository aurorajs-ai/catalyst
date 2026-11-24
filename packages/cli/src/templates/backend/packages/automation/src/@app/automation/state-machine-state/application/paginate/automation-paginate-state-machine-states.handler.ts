/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateStateMachineStatesService } from '@app/automation/state-machine-state/application/paginate/automation-paginate-state-machine-states.service.js';
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateStateMachineStatesHandler {
  constructor(private readonly paginateService: AutomationPaginateStateMachineStatesService) {}

  @Format(AutomationStateMachineStateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
