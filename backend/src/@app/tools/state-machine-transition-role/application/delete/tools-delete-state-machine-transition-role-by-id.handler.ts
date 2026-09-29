/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsDeleteStateMachineTransitionRoleByIdService } from '@app/tools/state-machine-transition-role/application/delete/tools-delete-state-machine-transition-role-by-id.service.js';
import { ToolsFindStateMachineTransitionRoleByIdService } from '@app/tools/state-machine-transition-role/application/find/tools-find-state-machine-transition-role-by-id.service.js';
import { ToolsStateMachineTransitionRoleFieldSchema } from '@app/tools/state-machine-transition-role/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteStateMachineTransitionRoleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteStateMachineTransitionRoleByIdService,
    private readonly findByIdService: ToolsFindStateMachineTransitionRoleByIdService,
  ) {}

  @EmitEvent('tools.stateMachineTransitionRole.deleted')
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

    await this.deleteByIdService.main(stateMachineTransitionId, roleId, constraint, handlerMeta);

    return stateMachineTransitionRole;
  }
}
