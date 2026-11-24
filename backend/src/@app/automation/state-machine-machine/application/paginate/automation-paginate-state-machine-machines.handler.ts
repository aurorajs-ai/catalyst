/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { AutomationPaginateStateMachineMachinesService } from '@app/automation/state-machine-machine/application/paginate/automation-paginate-state-machine-machines.service.js';
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationPaginateStateMachineMachinesHandler {
  constructor(private readonly paginateService: AutomationPaginateStateMachineMachinesService) {}

  @Format(AutomationStateMachineMachineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
