/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-transition.aurora.yaml
 */
import { AutomationCreateStateMachineTransitionInput } from '@api/graphql.js';
import { AutomationDrizzleStateMachineTransitionRepository } from '@app/automation/state-machine-transition/infrastructure/drizzle/automation-drizzle-state-machine-transition.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateStateMachineTransitionService {
  constructor(private readonly repository: AutomationDrizzleStateMachineTransitionRepository) {}

  async main(
    payload: AutomationCreateStateMachineTransitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
