/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionRoleInput,
  ToolsStateMachineTransitionRole,
} from '@api/graphql.js';
import { ToolsDrizzleStateMachineTransitionRoleRepository } from '@app/tools/state-machine-transition-role/infrastructure/drizzle/tools-drizzle-state-machine-transition-role.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateStateMachineTransitionRoleService {
  constructor(private readonly repository: ToolsDrizzleStateMachineTransitionRoleRepository) {}

  async main(
    payload: ToolsCreateStateMachineTransitionRoleInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: ToolsStateMachineTransitionRole) => ({
        where: {
          stateMachineTransitionId: { eq: aggregate.stateMachineTransitionId },
          roleId: { eq: aggregate.roleId },
        },
      }),
    });
  }
}
