/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import {
  ToolsAgentRun,
  ToolsCreateAgentRunInput,
  ToolsUpdateAgentRunByIdInput,
  ToolsUpdateAgentRunsInput,
} from '@api/graphql.js';
import { toolsAgentRunTable } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAgentRunRepository extends DrizzleCatalystRepository<
  typeof toolsAgentRunTable.$inferSelect,
  ToolsAgentRun,
  ToolsCreateAgentRunInput,
  ToolsUpdateAgentRunByIdInput,
  ToolsUpdateAgentRunsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = toolsAgentRunTable;
    this.queryKey = 'toolsAgentRun';
    this.aggregateName = 'ToolsAgentRun';
  }
}
