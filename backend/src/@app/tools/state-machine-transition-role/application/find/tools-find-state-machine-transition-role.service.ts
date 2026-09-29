/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsDrizzleStateMachineTransitionRoleRepository } from '@app/tools/state-machine-transition-role/infrastructure/drizzle/tools-drizzle-state-machine-transition-role.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineTransitionRoleService {
  constructor(private readonly repository: ToolsDrizzleStateMachineTransitionRoleRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransitionRole> {
    const stateMachineTransitionRole = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return stateMachineTransitionRole;
  }
}
