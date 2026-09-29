/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import {
  ToolsCreateStateMachineHistoryInput,
  ToolsStateMachineHistory,
  ToolsUpdateStateMachineHistoriesInput,
  ToolsUpdateStateMachineHistoryByIdInput,
} from '@api/graphql.js';
import { toolsStateMachineHistoryTable } from '@app/tools/state-machine-history/infrastructure/drizzle/tools-drizzle-state-machine-history.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleStateMachineHistoryRepository extends DrizzleCatalystRepository<
  typeof toolsStateMachineHistoryTable.$inferSelect,
  ToolsStateMachineHistory,
  ToolsCreateStateMachineHistoryInput,
  ToolsUpdateStateMachineHistoryByIdInput,
  ToolsUpdateStateMachineHistoriesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsStateMachineHistoryTable;
    this.queryKey = 'toolsStateMachineHistory';
    this.aggregateName = 'ToolsStateMachineHistory';
  }
}
