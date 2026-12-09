/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationDrizzleStateMachineTransitionRoleRepository } from '@app/automation/state-machine-transition-role/infrastructure/drizzle/automation-drizzle-state-machine-transition-role.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDeleteStateMachineTransitionRolesService {
  constructor(private readonly repository: AutomationDrizzleStateMachineTransitionRoleRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const stateMachineTransitionRoles = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (stateMachineTransitionRoles.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
