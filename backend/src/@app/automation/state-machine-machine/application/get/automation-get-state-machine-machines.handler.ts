/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { AutomationStateMachineMachine } from '@api/graphql.js';
import { AutomationGetStateMachineMachinesService } from '@app/automation/state-machine-machine/application/get/automation-get-state-machine-machines.service.js';
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetStateMachineMachinesHandler {
  constructor(private readonly getService: AutomationGetStateMachineMachinesService) {}

  @Format(AutomationStateMachineMachineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineMachine[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
