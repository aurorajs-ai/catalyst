/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsFindStateMachineTransitionRoleService } from '@app/tools/state-machine-transition-role/application/find/tools-find-state-machine-transition-role.service.js';
import { ToolsStateMachineTransitionRoleFieldSchema } from '@app/tools/state-machine-transition-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineTransitionRoleHandler {
  constructor(private readonly findService: ToolsFindStateMachineTransitionRoleService) {}

  @Format(ToolsStateMachineTransitionRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransitionRole> {
    const stateMachineTransitionRole = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!stateMachineTransitionRole) {
      throw new NotFoundException(`ToolsStateMachineTransitionRole not found`);
    }

    return stateMachineTransitionRole;
  }
}
