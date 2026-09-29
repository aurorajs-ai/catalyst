/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsFindStateMachineTransitionRoleByIdService } from '@app/tools/state-machine-transition-role/application/find/tools-find-state-machine-transition-role-by-id.service.js';
import { ToolsStateMachineTransitionRoleFieldSchema } from '@app/tools/state-machine-transition-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineTransitionRoleByIdHandler {
  constructor(private readonly findByIdService: ToolsFindStateMachineTransitionRoleByIdService) {}

  @Format(ToolsStateMachineTransitionRoleFieldSchema)
  async main(
    stateMachineTransitionId: string,
    roleId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransitionRole> {
    const stateMachineTransitionRole = await this.findByIdService.main(
      stateMachineTransitionId,
      roleId,
      constraint,
      handlerMeta,
    );

    if (!stateMachineTransitionRole) {
      throw new NotFoundException(
        `ToolsStateMachineTransitionRole with stateMachineTransitionId: ${stateMachineTransitionId}, roleId: ${roleId}, not found`,
      );
    }

    return stateMachineTransitionRole;
  }
}
