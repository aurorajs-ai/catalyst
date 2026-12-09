/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRole } from '@api/graphql.js';
import { AutomationFindStateMachineTransitionRoleByIdService } from '@app/automation/state-machine-transition-role/application/find/automation-find-state-machine-transition-role-by-id.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineTransitionRoleByIdHandler {
  constructor(
    private readonly findByIdService: AutomationFindStateMachineTransitionRoleByIdService,
  ) {}

  @Format(AutomationStateMachineTransitionRoleFieldSchema)
  async main(
    stateMachineTransitionId: string,
    roleId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineTransitionRole> {
    const stateMachineTransitionRole = await this.findByIdService.main(
      stateMachineTransitionId,
      roleId,
      constraint,
      handlerMeta,
    );

    if (!stateMachineTransitionRole) {
      throw new NotFoundException(
        `AutomationStateMachineTransitionRole with stateMachineTransitionId: ${stateMachineTransitionId}, roleId: ${roleId}, not found`,
      );
    }

    return stateMachineTransitionRole;
  }
}
