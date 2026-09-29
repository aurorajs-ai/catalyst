/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsDrizzleStateMachineTransitionRoleRepository } from '@app/tools/state-machine-transition-role/infrastructure/drizzle/tools-drizzle-state-machine-transition-role.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteStateMachineTransitionRolesService {
  constructor(private readonly repository: ToolsDrizzleStateMachineTransitionRoleRepository) {}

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
