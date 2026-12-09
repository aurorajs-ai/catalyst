/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy } from '@api/graphql.js';
import { ToolsGetAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/application/get/tools-get-assistant-usage-policies.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAssistantUsagePoliciesHandler {
  constructor(private readonly getService: ToolsGetAssistantUsagePoliciesService) {}

  @Format(ToolsAssistantUsagePolicyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsagePolicy[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
