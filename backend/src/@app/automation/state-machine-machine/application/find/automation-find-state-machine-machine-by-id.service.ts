/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { AutomationStateMachineMachine } from '@api/graphql.js';
import { AutomationDrizzleStateMachineMachineRepository } from '@app/automation/state-machine-machine/infrastructure/drizzle/automation-drizzle-state-machine-machine.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineMachineByIdService {
  constructor(private readonly repository: AutomationDrizzleStateMachineMachineRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineMachine> {
    const stateMachineMachine = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return stateMachineMachine;
  }
}
