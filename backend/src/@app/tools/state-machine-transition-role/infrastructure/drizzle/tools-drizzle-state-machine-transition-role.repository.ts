/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionRoleInput,
  ToolsStateMachineTransitionRole,
  ToolsUpdateStateMachineTransitionRoleByIdInput,
  ToolsUpdateStateMachineTransitionRolesInput,
} from '@api/graphql.js';
import { toolsStateMachineTransitionRoleTable } from '@app/tools/state-machine-transition-role/infrastructure/drizzle/tools-drizzle-state-machine-transition-role.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleStateMachineTransitionRoleRepository extends DrizzleCatalystRepository<
  typeof toolsStateMachineTransitionRoleTable.$inferSelect,
  ToolsStateMachineTransitionRole,
  ToolsCreateStateMachineTransitionRoleInput,
  ToolsUpdateStateMachineTransitionRoleByIdInput,
  ToolsUpdateStateMachineTransitionRolesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsStateMachineTransitionRoleTable;
    this.queryKey = 'toolsStateMachineTransitionRole';
    this.aggregateName = 'ToolsStateMachineTransitionRole';
  }
}
