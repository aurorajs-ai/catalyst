/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRole } from '@api/graphql.js';
import { AutomationFindStateMachineTransitionRoleService } from '@app/automation/state-machine-transition-role/application/find/automation-find-state-machine-transition-role.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineTransitionRoleHandler {
  constructor(private readonly findService: AutomationFindStateMachineTransitionRoleService) {}

  @Format(AutomationStateMachineTransitionRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransitionRole> {
    const stateMachineTransitionRole = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!stateMachineTransitionRole) {
      throw new NotFoundException(`AutomationStateMachineTransitionRole not found`);
    }

    return stateMachineTransitionRole;
  }
}
