/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import {
  ToolsCreateStateMachineMachineInput,
  ToolsStateMachineMachine,
  ToolsUpdateStateMachineMachineByIdInput,
  ToolsUpdateStateMachineMachinesInput,
} from '@api/graphql.js';
import { toolsStateMachineMachineTable } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleStateMachineMachineRepository extends DrizzleCatalystRepository<
  typeof toolsStateMachineMachineTable.$inferSelect,
  ToolsStateMachineMachine,
  ToolsCreateStateMachineMachineInput,
  ToolsUpdateStateMachineMachineByIdInput,
  ToolsUpdateStateMachineMachinesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsStateMachineMachineTable;
    this.queryKey = 'toolsStateMachineMachine';
    this.aggregateName = 'ToolsStateMachineMachine';
  }
}
