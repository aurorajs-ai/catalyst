/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineState } from '@api/graphql.js';
import { AutomationFindStateMachineStateByIdService } from '@app/automation/state-machine-state/application/find/automation-find-state-machine-state-by-id.service.js';
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineStateByIdHandler {
  constructor(private readonly findByIdService: AutomationFindStateMachineStateByIdService) {}

  @Format(AutomationStateMachineStateFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineState> {
    const stateMachineState = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineState) {
      throw new NotFoundException(`AutomationStateMachineState with id: ${id}, not found`);
    }

    return stateMachineState;
  }
}
