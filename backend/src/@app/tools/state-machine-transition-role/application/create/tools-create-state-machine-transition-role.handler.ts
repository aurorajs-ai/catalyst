/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionRoleInput,
  ToolsStateMachineTransitionRole,
} from '@api/graphql.js';
import { ToolsCreateStateMachineTransitionRoleService } from '@app/tools/state-machine-transition-role/application/create/tools-create-state-machine-transition-role.service.js';
import { ToolsFindStateMachineTransitionRoleByIdService } from '@app/tools/state-machine-transition-role/application/find/tools-find-state-machine-transition-role-by-id.service.js';
import { ToolsStateMachineTransitionRoleFieldSchema } from '@app/tools/state-machine-transition-role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateStateMachineTransitionRoleHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateStateMachineTransitionRoleService,
    private readonly findByIdService: ToolsFindStateMachineTransitionRoleByIdService,
  ) {}

  @EmitEvent('tools.stateMachineTransitionRole.created')
  @ApplySchema({ schema: ToolsStateMachineTransitionRoleFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateStateMachineTransitionRoleInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransitionRole> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(
      payload.stateMachineTransitionId,
      payload.roleId,
      {},
      handlerMeta,
    );
  }
}
