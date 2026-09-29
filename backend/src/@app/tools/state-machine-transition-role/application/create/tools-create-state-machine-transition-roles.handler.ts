/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsCreateStateMachineTransitionRoleInput } from '@api/graphql.js';
import { ToolsCreateStateMachineTransitionRolesService } from '@app/tools/state-machine-transition-role/application/create/tools-create-state-machine-transition-roles.service.js';
import { ToolsStateMachineTransitionRoleFieldSchema } from '@app/tools/state-machine-transition-role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateStateMachineTransitionRolesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateStateMachineTransitionRolesService,
  ) {}

  @EmitEvent('tools.stateMachineTransitionRole.created', { returnInputPayload: true })
  @ApplySchema({ schema: ToolsStateMachineTransitionRoleFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateStateMachineTransitionRoleInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
