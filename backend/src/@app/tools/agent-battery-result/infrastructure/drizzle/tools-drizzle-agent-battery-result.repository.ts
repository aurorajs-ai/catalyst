/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import {
  ToolsAgentBatteryResult,
  ToolsCreateAgentBatteryResultInput,
  ToolsUpdateAgentBatteryResultByIdInput,
  ToolsUpdateAgentBatteryResultsInput,
} from '@api/graphql.js';
import { toolsAgentBatteryResultTable } from '@app/tools/agent-battery-result/infrastructure/drizzle/tools-drizzle-agent-battery-result.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAgentBatteryResultRepository extends DrizzleCatalystRepository<
  typeof toolsAgentBatteryResultTable.$inferSelect,
  ToolsAgentBatteryResult,
  ToolsCreateAgentBatteryResultInput,
  ToolsUpdateAgentBatteryResultByIdInput,
  ToolsUpdateAgentBatteryResultsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = toolsAgentBatteryResultTable;
    this.queryKey = 'toolsAgentBatteryResult';
    this.aggregateName = 'ToolsAgentBatteryResult';
  }
}
