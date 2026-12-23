/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import {
  ToolsAgentVersion,
  ToolsCreateAgentVersionInput,
  ToolsUpdateAgentVersionByIdInput,
  ToolsUpdateAgentVersionsInput,
} from '@api/graphql.js';
import { toolsAgentVersionTable } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAgentVersionRepository extends DrizzleCatalystRepository<
  typeof toolsAgentVersionTable.$inferSelect,
  ToolsAgentVersion,
  ToolsCreateAgentVersionInput,
  ToolsUpdateAgentVersionByIdInput,
  ToolsUpdateAgentVersionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = toolsAgentVersionTable;
    this.queryKey = 'toolsAgentVersion';
    this.aggregateName = 'ToolsAgentVersion';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
