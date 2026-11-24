/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationUpdateStateMachineTransitionByIdInput } from '@api/graphql.js';
import { AutomationDrizzleStateMachineTransitionRepository } from '@app/automation/state-machine-transition/infrastructure/drizzle/automation-drizzle-state-machine-transition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateStateMachineTransitionByIdService {
  constructor(private readonly repository: AutomationDrizzleStateMachineTransitionRepository) {}

  async main(
    payload: AutomationUpdateStateMachineTransitionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
