/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationDrizzleStateMachineTransitionRoleRepository } from '@app/automation/state-machine-transition-role/infrastructure/drizzle/automation-drizzle-state-machine-transition-role.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDeleteStateMachineTransitionRoleByIdService {
  constructor(private readonly repository: AutomationDrizzleStateMachineTransitionRoleRepository) {}

  async main(
    stateMachineTransitionId: string,
    roleId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const stateMachineTransitionRole = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        stateMachineTransitionId: stateMachineTransitionId,
        roleId: roleId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        stateMachineTransitionId: stateMachineTransitionRole.stateMachineTransitionId,
        roleId: stateMachineTransitionRole.roleId,
      },
    });
  }
}
