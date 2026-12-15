/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationCreateStateMachineTransitionRoleInput,
  AutomationStateMachineTransitionRole,
  AutomationUpdateStateMachineTransitionRoleByIdInput,
  AutomationUpdateStateMachineTransitionRolesInput,
} from '@api/graphql.js';
import { automationStateMachineTransitionRoleTable } from '@app/automation/state-machine-transition-role/infrastructure/drizzle/automation-drizzle-state-machine-transition-role.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDrizzleStateMachineTransitionRoleRepository extends DrizzleCatalystRepository<
  typeof automationStateMachineTransitionRoleTable.$inferSelect,
  AutomationStateMachineTransitionRole,
  AutomationCreateStateMachineTransitionRoleInput,
  AutomationUpdateStateMachineTransitionRoleByIdInput,
  AutomationUpdateStateMachineTransitionRolesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = automationStateMachineTransitionRoleTable;
    this.queryKey = 'automationStateMachineTransitionRole';
    this.aggregateName = 'AutomationStateMachineTransitionRole';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
