/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import {
  ToolsAgentBatteryRun,
  ToolsCreateAgentBatteryRunInput,
  ToolsUpdateAgentBatteryRunByIdInput,
  ToolsUpdateAgentBatteryRunsInput,
} from '@api/graphql.js';
import { toolsAgentBatteryRunTable } from '@app/tools/agent-battery-run/infrastructure/drizzle/tools-drizzle-agent-battery-run.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAgentBatteryRunRepository extends DrizzleCatalystRepository<
  typeof toolsAgentBatteryRunTable.$inferSelect,
  ToolsAgentBatteryRun,
  ToolsCreateAgentBatteryRunInput,
  ToolsUpdateAgentBatteryRunByIdInput,
  ToolsUpdateAgentBatteryRunsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = toolsAgentBatteryRunTable;
    this.queryKey = 'toolsAgentBatteryRun';
    this.aggregateName = 'ToolsAgentBatteryRun';
  }
}
