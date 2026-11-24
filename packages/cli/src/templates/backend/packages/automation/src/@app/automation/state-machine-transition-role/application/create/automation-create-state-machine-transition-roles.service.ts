/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationCreateStateMachineTransitionRoleInput } from '@api/graphql.js';
import { AutomationDrizzleStateMachineTransitionRoleRepository } from '@app/automation/state-machine-transition-role/infrastructure/drizzle/automation-drizzle-state-machine-transition-role.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateStateMachineTransitionRolesService {
  constructor(private readonly repository: AutomationDrizzleStateMachineTransitionRoleRepository) {}

  async main(
    payload: AutomationCreateStateMachineTransitionRoleInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
