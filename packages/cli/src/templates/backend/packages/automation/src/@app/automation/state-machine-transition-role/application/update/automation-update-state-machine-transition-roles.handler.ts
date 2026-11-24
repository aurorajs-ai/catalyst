/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationStateMachineTransitionRole,
  AutomationUpdateStateMachineTransitionRolesInput,
} from '@api/graphql.js';
import { AutomationGetStateMachineTransitionRolesService } from '@app/automation/state-machine-transition-role/application/get/automation-get-state-machine-transition-roles.service.js';
import { AutomationUpdateStateMachineTransitionRolesService } from '@app/automation/state-machine-transition-role/application/update/automation-update-state-machine-transition-roles.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateStateMachineTransitionRolesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: AutomationUpdateStateMachineTransitionRolesService,
    private readonly getService: AutomationGetStateMachineTransitionRolesService,
  ) {}

  @EmitEvent('automation.stateMachineTransitionRole.updated')
  @ApplySchema({ schema: AutomationStateMachineTransitionRoleFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateStateMachineTransitionRolesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransitionRole[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
