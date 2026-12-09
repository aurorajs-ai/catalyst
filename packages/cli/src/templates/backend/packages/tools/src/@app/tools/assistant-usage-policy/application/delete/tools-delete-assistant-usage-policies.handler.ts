/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy } from '@api/graphql.js';
import { ToolsDeleteAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/application/delete/tools-delete-assistant-usage-policies.service.js';
import { ToolsGetAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/application/get/tools-get-assistant-usage-policies.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteAssistantUsagePoliciesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteAssistantUsagePoliciesService,
    private readonly getService: ToolsGetAssistantUsagePoliciesService,
  ) {}

  @EmitEvent('tools.assistantUsagePolicy.deleted')
  @Format(ToolsAssistantUsagePolicyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsagePolicy[]> {
    const assistantUsagePolicies = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return assistantUsagePolicies;
  }
}
