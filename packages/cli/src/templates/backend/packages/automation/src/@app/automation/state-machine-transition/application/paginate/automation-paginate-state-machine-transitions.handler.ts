/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateStateMachineTransitionsService } from '@app/automation/state-machine-transition/application/paginate/automation-paginate-state-machine-transitions.service.js';
import { AutomationStateMachineTransitionFieldSchema } from '@app/automation/state-machine-transition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateStateMachineTransitionsHandler {
  constructor(private readonly paginateService: AutomationPaginateStateMachineTransitionsService) {}

  @Format(AutomationStateMachineTransitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
