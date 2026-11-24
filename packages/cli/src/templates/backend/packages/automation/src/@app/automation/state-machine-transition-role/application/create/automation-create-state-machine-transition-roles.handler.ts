/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationCreateStateMachineTransitionRoleInput } from '@api/graphql.js';
import { AutomationCreateStateMachineTransitionRolesService } from '@app/automation/state-machine-transition-role/application/create/automation-create-state-machine-transition-roles.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateStateMachineTransitionRolesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateStateMachineTransitionRolesService,
  ) {}

  @EmitEvent('automation.stateMachineTransitionRole.created', { returnInputPayload: true })
  @ApplySchema({ schema: AutomationStateMachineTransitionRoleFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateStateMachineTransitionRoleInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
