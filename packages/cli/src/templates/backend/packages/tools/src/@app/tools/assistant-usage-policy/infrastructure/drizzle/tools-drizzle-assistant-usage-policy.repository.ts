/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import {
  ToolsAssistantUsagePolicy,
  ToolsCreateAssistantUsagePolicyInput,
  ToolsUpdateAssistantUsagePoliciesInput,
  ToolsUpdateAssistantUsagePolicyByIdInput,
} from '@api/graphql.js';
import { toolsAssistantUsagePolicyTable } from '@app/tools/assistant-usage-policy/infrastructure/drizzle/tools-drizzle-assistant-usage-policy.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAssistantUsagePolicyRepository extends DrizzleCatalystRepository<
  typeof toolsAssistantUsagePolicyTable.$inferSelect,
  ToolsAssistantUsagePolicy,
  ToolsCreateAssistantUsagePolicyInput,
  ToolsUpdateAssistantUsagePolicyByIdInput,
  ToolsUpdateAssistantUsagePoliciesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = toolsAssistantUsagePolicyTable;
    this.queryKey = 'toolsAssistantUsagePolicy';
    this.aggregateName = 'ToolsAssistantUsagePolicy';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
