/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-transition-role.aurora.yaml
 */
import {
  AutomationCreateStateMachineTransitionRoleInput,
  AutomationStateMachineTransitionRole,
} from '@api/graphql.js';
import { AutomationDrizzleStateMachineTransitionRoleRepository } from '@app/automation/state-machine-transition-role/infrastructure/drizzle/automation-drizzle-state-machine-transition-role.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateStateMachineTransitionRoleService {
  constructor(private readonly repository: AutomationDrizzleStateMachineTransitionRoleRepository) {}

  async main(
    payload: AutomationCreateStateMachineTransitionRoleInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: AutomationStateMachineTransitionRole) => ({
        where: {
          stateMachineTransitionId: { eq: aggregate.stateMachineTransitionId },
          roleId: { eq: aggregate.roleId },
        },
      }),
    });
  }
}
