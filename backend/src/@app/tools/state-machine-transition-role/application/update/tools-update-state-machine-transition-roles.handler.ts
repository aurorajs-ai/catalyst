/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsStateMachineTransitionRole,
  ToolsUpdateStateMachineTransitionRolesInput,
} from '@api/graphql.js';
import { ToolsGetStateMachineTransitionRolesService } from '@app/tools/state-machine-transition-role/application/get/tools-get-state-machine-transition-roles.service.js';
import { ToolsUpdateStateMachineTransitionRolesService } from '@app/tools/state-machine-transition-role/application/update/tools-update-state-machine-transition-roles.service.js';
import { ToolsStateMachineTransitionRoleFieldSchema } from '@app/tools/state-machine-transition-role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateStateMachineTransitionRolesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: ToolsUpdateStateMachineTransitionRolesService,
    private readonly getService: ToolsGetStateMachineTransitionRolesService,
  ) {}

  @EmitEvent('tools.stateMachineTransitionRole.updated')
  @ApplySchema({ schema: ToolsStateMachineTransitionRoleFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateStateMachineTransitionRolesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransitionRole[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
