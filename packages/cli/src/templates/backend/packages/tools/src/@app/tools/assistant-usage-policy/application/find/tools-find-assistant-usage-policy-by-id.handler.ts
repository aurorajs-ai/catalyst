/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy } from '@api/graphql.js';
import { ToolsFindAssistantUsagePolicyByIdService } from '@app/tools/assistant-usage-policy/application/find/tools-find-assistant-usage-policy-by-id.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAssistantUsagePolicyByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAssistantUsagePolicyByIdService) {}

  @Format(ToolsAssistantUsagePolicyFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsagePolicy> {
    const assistantUsagePolicy = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!assistantUsagePolicy) {
      throw new NotFoundException(`ToolsAssistantUsagePolicy with id: ${id}, not found`);
    }

    return assistantUsagePolicy;
  }
}
