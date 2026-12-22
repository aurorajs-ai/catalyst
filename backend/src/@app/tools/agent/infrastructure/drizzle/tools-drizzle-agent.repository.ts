/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import {
  ToolsAgent,
  ToolsCreateAgentInput,
  ToolsUpdateAgentByIdInput,
  ToolsUpdateAgentsInput,
} from '@api/graphql.js';
import { toolsAgentTable } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAgentRepository extends DrizzleCatalystRepository<
  typeof toolsAgentTable.$inferSelect,
  ToolsAgent,
  ToolsCreateAgentInput,
  ToolsUpdateAgentByIdInput,
  ToolsUpdateAgentsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = toolsAgentTable;
    this.queryKey = 'toolsAgent';
    this.aggregateName = 'ToolsAgent';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
