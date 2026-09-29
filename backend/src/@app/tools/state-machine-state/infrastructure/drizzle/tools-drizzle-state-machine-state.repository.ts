/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import {
  ToolsCreateStateMachineStateInput,
  ToolsStateMachineState,
  ToolsUpdateStateMachineStateByIdInput,
  ToolsUpdateStateMachineStatesInput,
} from '@api/graphql.js';
import { toolsStateMachineStateTable } from '@app/tools/state-machine-state/infrastructure/drizzle/tools-drizzle-state-machine-state.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleStateMachineStateRepository extends DrizzleCatalystRepository<
  typeof toolsStateMachineStateTable.$inferSelect,
  ToolsStateMachineState,
  ToolsCreateStateMachineStateInput,
  ToolsUpdateStateMachineStateByIdInput,
  ToolsUpdateStateMachineStatesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsStateMachineStateTable;
    this.queryKey = 'toolsStateMachineState';
    this.aggregateName = 'ToolsStateMachineState';
  }
}
