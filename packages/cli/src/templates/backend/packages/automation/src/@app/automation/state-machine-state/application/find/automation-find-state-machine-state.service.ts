/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineState } from '@api/graphql.js';
import { AutomationDrizzleStateMachineStateRepository } from '@app/automation/state-machine-state/infrastructure/drizzle/automation-drizzle-state-machine-state.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineStateService {
  constructor(private readonly repository: AutomationDrizzleStateMachineStateRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineState> {
    const stateMachineState = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return stateMachineState;
  }
}
