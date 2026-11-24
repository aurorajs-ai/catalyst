/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineTransition } from '@api/graphql.js';
import { AutomationGetStateMachineTransitionsService } from '@app/automation/state-machine-transition/application/get/automation-get-state-machine-transitions.service.js';
import { AutomationStateMachineTransitionFieldSchema } from '@app/automation/state-machine-transition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetStateMachineTransitionsHandler {
  constructor(private readonly getService: AutomationGetStateMachineTransitionsService) {}

  @Format(AutomationStateMachineTransitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
