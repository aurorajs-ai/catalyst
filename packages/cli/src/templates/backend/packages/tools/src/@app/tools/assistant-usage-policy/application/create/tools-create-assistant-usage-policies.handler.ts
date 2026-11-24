/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsCreateAssistantUsagePolicyInput } from '@api/graphql.js';
import { ToolsCreateAssistantUsagePoliciesService } from '@app/tools/assistant-usage-policy/application/create/tools-create-assistant-usage-policies.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateAssistantUsagePoliciesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateAssistantUsagePoliciesService,
  ) {}

  @EmitEvent('tools.assistantUsagePolicy.created', { returnInputPayload: true })
  @ApplySchema({ schema: ToolsAssistantUsagePolicyFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateAssistantUsagePolicyInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
