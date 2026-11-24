/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy, ToolsUpdateAssistantUsagePoliciesInput } from '@api/graphql.js';
import { ToolsGetAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/application/get/tools-get-assistant-usage-policies.service.js';
import { ToolsUpdateAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/application/update/tools-update-assistant-usage-policies.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateAssistantUsagePoliciesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: ToolsUpdateAssistantUsagePoliciesService,
    private readonly getService: ToolsGetAssistantUsagePoliciesService,
  ) {}

  @EmitEvent('tools.assistantUsagePolicy.updated')
  @ApplySchema({ schema: ToolsAssistantUsagePolicyFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateAssistantUsagePoliciesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsagePolicy[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
