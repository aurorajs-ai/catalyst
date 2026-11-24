/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRole } from '@api/graphql.js';
import { AutomationDeleteStateMachineTransitionRolesService } from '@app/automation/state-machine-transition-role/application/delete/automation-delete-state-machine-transition-roles.service.js';
import { AutomationGetStateMachineTransitionRolesService } from '@app/automation/state-machine-transition-role/application/get/automation-get-state-machine-transition-roles.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteStateMachineTransitionRolesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: AutomationDeleteStateMachineTransitionRolesService,
    private readonly getService: AutomationGetStateMachineTransitionRolesService,
  ) {}

  @EmitEvent('automation.stateMachineTransitionRole.deleted')
  @Format(AutomationStateMachineTransitionRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransitionRole[]> {
    const stateMachineTransitionRoles = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return stateMachineTransitionRoles;
  }
}
