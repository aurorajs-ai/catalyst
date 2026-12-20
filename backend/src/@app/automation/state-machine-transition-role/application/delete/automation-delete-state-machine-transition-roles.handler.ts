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
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const stateMachineTransitionRoles = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return stateMachineTransitionRoles;
  }
}
