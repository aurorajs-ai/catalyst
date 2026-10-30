/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-usage.aurora.yaml
 */
import {
  ToolsAssistantUsage,
  ToolsCreateAssistantUsageInput,
  ToolsUpdateAssistantUsageByIdInput,
  ToolsUpdateAssistantUsagesInput,
} from '@api/graphql.js';
import { toolsAssistantUsageTable } from '@app/tools/assistant-usage/infrastructure/drizzle/tools-drizzle-assistant-usage.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAssistantUsageRepository extends DrizzleCatalystRepository<
  typeof toolsAssistantUsageTable.$inferSelect,
  ToolsAssistantUsage,
  ToolsCreateAssistantUsageInput,
  ToolsUpdateAssistantUsageByIdInput,
  ToolsUpdateAssistantUsagesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsAssistantUsageTable;
    this.queryKey = 'toolsAssistantUsage';
    this.aggregateName = 'ToolsAssistantUsage';
  }
}
