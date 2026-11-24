/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { AutomationStateMachineMachine } from '@api/graphql.js';
import { AutomationDrizzleStateMachineMachineRepository } from '@app/automation/state-machine-machine/infrastructure/drizzle/automation-drizzle-state-machine-machine.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineMachineService {
  constructor(private readonly repository: AutomationDrizzleStateMachineMachineRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineMachine> {
    const stateMachineMachine = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return stateMachineMachine;
  }
}
