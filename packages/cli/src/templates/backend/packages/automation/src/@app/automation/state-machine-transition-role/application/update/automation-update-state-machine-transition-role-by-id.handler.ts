/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationStateMachineTransitionRole,
  AutomationUpdateStateMachineTransitionRoleByIdInput,
} from '@api/graphql.js';
import { AutomationFindStateMachineTransitionRoleByIdService } from '@app/automation/state-machine-transition-role/application/find/automation-find-state-machine-transition-role-by-id.service.js';
import { AutomationUpdateStateMachineTransitionRoleByIdService } from '@app/automation/state-machine-transition-role/application/update/automation-update-state-machine-transition-role-by-id.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateStateMachineTransitionRoleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateStateMachineTransitionRoleByIdService,
    private readonly findByIdService: AutomationFindStateMachineTransitionRoleByIdService,
  ) {}

  @EmitEvent('automation.stateMachineTransitionRole.updated')
  @ApplySchema({ schema: AutomationStateMachineTransitionRoleFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateStateMachineTransitionRoleByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransitionRole> {
    const stateMachineTransitionRole = await this.findByIdService.main(
      payload.stateMachineTransitionId,
      payload.roleId,
      constraint,
      handlerMeta,
    );

    if (!stateMachineTransitionRole) {
      throw new NotFoundException(
        `AutomationStateMachineTransitionRole with stateMachineTransitionId: ${payload.stateMachineTransitionId}, roleId: ${payload.roleId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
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
