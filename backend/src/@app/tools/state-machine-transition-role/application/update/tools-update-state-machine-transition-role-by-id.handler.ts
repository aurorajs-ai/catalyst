/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsStateMachineTransitionRole,
  ToolsUpdateStateMachineTransitionRoleByIdInput,
} from '@api/graphql.js';
import { ToolsFindStateMachineTransitionRoleByIdService } from '@app/tools/state-machine-transition-role/application/find/tools-find-state-machine-transition-role-by-id.service.js';
import { ToolsUpdateStateMachineTransitionRoleByIdService } from '@app/tools/state-machine-transition-role/application/update/tools-update-state-machine-transition-role-by-id.service.js';
import { ToolsStateMachineTransitionRoleFieldSchema } from '@app/tools/state-machine-transition-role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateStateMachineTransitionRoleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateStateMachineTransitionRoleByIdService,
    private readonly findByIdService: ToolsFindStateMachineTransitionRoleByIdService,
  ) {}

  @EmitEvent('tools.stateMachineTransitionRole.updated')
  @ApplySchema({ schema: ToolsStateMachineTransitionRoleFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateStateMachineTransitionRoleByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransitionRole> {
    const stateMachineTransitionRole = await this.findByIdService.main(
      payload.stateMachineTransitionId,
      payload.roleId,
      constraint,
      handlerMeta,
    );

    if (!stateMachineTransitionRole) {
      throw new NotFoundException(
        `ToolsStateMachineTransitionRole with stateMachineTransitionId: ${payload.stateMachineTransitionId}, roleId: ${payload.roleId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, stateMachineTransitionRole);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        stateMachineTransitionId: payload.stateMachineTransitionId,
        roleId: payload.roleId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.stateMachineTransitionId,
      payload.roleId,
      constraint,
      handlerMeta,
    );
  }
}
