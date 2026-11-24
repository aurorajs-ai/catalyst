/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationUpdateStateMachineTransitionRoleByIdInput } from '@api/graphql.js';
import { AutomationDrizzleStateMachineTransitionRoleRepository } from '@app/automation/state-machine-transition-role/infrastructure/drizzle/automation-drizzle-state-machine-transition-role.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateStateMachineTransitionRoleByIdService {
  constructor(private readonly repository: AutomationDrizzleStateMachineTransitionRoleRepository) {}

  async main(
    payload: AutomationUpdateStateMachineTransitionRoleByIdInput,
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
