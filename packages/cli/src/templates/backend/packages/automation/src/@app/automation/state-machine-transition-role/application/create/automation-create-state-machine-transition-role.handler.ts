/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationCreateStateMachineTransitionRoleInput,
  AutomationStateMachineTransitionRole,
} from '@api/graphql.js';
import { AutomationCreateStateMachineTransitionRoleService } from '@app/automation/state-machine-transition-role/application/create/automation-create-state-machine-transition-role.service.js';
import { AutomationFindStateMachineTransitionRoleByIdService } from '@app/automation/state-machine-transition-role/application/find/automation-find-state-machine-transition-role-by-id.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateStateMachineTransitionRoleHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateStateMachineTransitionRoleService,
    private readonly findByIdService: AutomationFindStateMachineTransitionRoleByIdService,
  ) {}

  @EmitEvent('automation.stateMachineTransitionRole.created')
  @ApplySchema({ schema: AutomationStateMachineTransitionRoleFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateStateMachineTransitionRoleInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransitionRole> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(
      payload.stateMachineTransitionId,
      payload.roleId,
      {},
      handlerMeta,
    );
  }
}
