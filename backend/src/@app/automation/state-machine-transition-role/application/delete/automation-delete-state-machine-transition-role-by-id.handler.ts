/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRole } from '@api/graphql.js';
import { AutomationDeleteStateMachineTransitionRoleByIdService } from '@app/automation/state-machine-transition-role/application/delete/automation-delete-state-machine-transition-role-by-id.service.js';
import { AutomationFindStateMachineTransitionRoleByIdService } from '@app/automation/state-machine-transition-role/application/find/automation-find-state-machine-transition-role-by-id.service.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteStateMachineTransitionRoleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteStateMachineTransitionRoleByIdService,
    private readonly findByIdService: AutomationFindStateMachineTransitionRoleByIdService,
  ) {}

  @EmitEvent('automation.stateMachineTransitionRole.deleted')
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

    await this.deleteByIdService.main(stateMachineTransitionId, roleId, constraint, handlerMeta);

    return stateMachineTransitionRole;
  }
}
