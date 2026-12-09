/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy } from '@api/graphql.js';
import { ToolsFindAssistantUsagePolicyService } from '@app/tools/assistant-usage-policy/application/find/tools-find-assistant-usage-policy.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAssistantUsagePolicyHandler {
  constructor(private readonly findService: ToolsFindAssistantUsagePolicyService) {}

  @Format(ToolsAssistantUsagePolicyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsagePolicy> {
    const assistantUsagePolicy = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!assistantUsagePolicy) {
      throw new NotFoundException(`ToolsAssistantUsagePolicy not found`);
    }

    return assistantUsagePolicy;
  }
}
