/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy } from '@api/graphql.js';
import { ToolsDrizzleAssistantUsagePolicyRepository } from '@app/tools/assistant-usage-policy/infrastructure/drizzle/tools-drizzle-assistant-usage-policy.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAssistantUsagePolicyService {
  constructor(private readonly repository: ToolsDrizzleAssistantUsagePolicyRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsagePolicy> {
    const assistantUsagePolicy = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return assistantUsagePolicy;
  }
}
