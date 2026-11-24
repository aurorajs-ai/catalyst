/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { AutomationStateMachineMachine } from '@api/graphql.js';
import { AutomationFindStateMachineMachineByIdService } from '@app/automation/state-machine-machine/application/find/automation-find-state-machine-machine-by-id.service.js';
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineMachineByIdHandler {
  constructor(private readonly findByIdService: AutomationFindStateMachineMachineByIdService) {}

  @Format(AutomationStateMachineMachineFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineMachine> {
    const stateMachineMachine = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineMachine) {
      throw new NotFoundException(`AutomationStateMachineMachine with id: ${id}, not found`);
    }

    return stateMachineMachine;
  }
}
