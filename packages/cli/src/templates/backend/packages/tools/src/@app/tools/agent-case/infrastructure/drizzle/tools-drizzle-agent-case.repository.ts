/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import {
  ToolsAgentCase,
  ToolsCreateAgentCaseInput,
  ToolsUpdateAgentCaseByIdInput,
  ToolsUpdateAgentCasesInput,
} from '@api/graphql.js';
import { toolsAgentCaseTable } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAgentCaseRepository extends DrizzleCatalystRepository<
  typeof toolsAgentCaseTable.$inferSelect,
  ToolsAgentCase,
  ToolsCreateAgentCaseInput,
  ToolsUpdateAgentCaseByIdInput,
  ToolsUpdateAgentCasesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = toolsAgentCaseTable;
    this.queryKey = 'toolsAgentCase';
    this.aggregateName = 'ToolsAgentCase';
  }
}
