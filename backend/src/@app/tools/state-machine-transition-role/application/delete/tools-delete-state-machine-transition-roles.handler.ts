/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRole } from '@api/graphql.js';
import { ToolsDeleteStateMachineTransitionRolesService } from '@app/tools/state-machine-transition-role/application/delete/tools-delete-state-machine-transition-roles.service.js';
import { ToolsGetStateMachineTransitionRolesService } from '@app/tools/state-machine-transition-role/application/get/tools-get-state-machine-transition-roles.service.js';
import { ToolsStateMachineTransitionRoleFieldSchema } from '@app/tools/state-machine-transition-role/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteStateMachineTransitionRolesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteStateMachineTransitionRolesService,
    private readonly getService: ToolsGetStateMachineTransitionRolesService,
  ) {}

  @EmitEvent('tools.stateMachineTransitionRole.deleted')
  @Format(ToolsStateMachineTransitionRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransitionRole[]> {
    const stateMachineTransitionRoles = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return stateMachineTransitionRoles;
  }
}
