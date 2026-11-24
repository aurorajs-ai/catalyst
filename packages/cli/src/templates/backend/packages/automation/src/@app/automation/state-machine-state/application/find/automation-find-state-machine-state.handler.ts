/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineState } from '@api/graphql.js';
import { AutomationFindStateMachineStateService } from '@app/automation/state-machine-state/application/find/automation-find-state-machine-state.service.js';
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineStateHandler {
  constructor(private readonly findService: AutomationFindStateMachineStateService) {}

  @Format(AutomationStateMachineStateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineState> {
    const stateMachineState = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!stateMachineState) {
      throw new NotFoundException(`AutomationStateMachineState not found`);
    }

    return stateMachineState;
  }
}
