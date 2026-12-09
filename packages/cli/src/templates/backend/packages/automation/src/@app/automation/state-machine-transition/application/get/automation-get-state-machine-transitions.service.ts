/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineTransition } from '@api/graphql.js';
import { AutomationDrizzleStateMachineTransitionRepository } from '@app/automation/state-machine-transition/infrastructure/drizzle/automation-drizzle-state-machine-transition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetStateMachineTransitionsService {
  constructor(private readonly repository: AutomationDrizzleStateMachineTransitionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransition[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
