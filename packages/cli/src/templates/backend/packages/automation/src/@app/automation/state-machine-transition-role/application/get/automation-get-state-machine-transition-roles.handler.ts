/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-transition-role.aurora.yaml
 */
import { AutomationStateMachineTransitionRole } from '@api/graphql.js';
import { AutomationGetStateMachineTransitionRolesService } from '@app/automation/state-machine-transition-role/application/get/automation-get-state-machine-transition-roles.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetStateMachineTransitionRolesHandler {
  constructor(private readonly getService: AutomationGetStateMachineTransitionRolesService) {}

  @Format(AutomationStateMachineTransitionRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransitionRole[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
