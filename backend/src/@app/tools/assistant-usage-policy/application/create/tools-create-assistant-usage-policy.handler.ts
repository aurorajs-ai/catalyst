/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy, ToolsCreateAssistantUsagePolicyInput } from '@api/graphql.js';
import { ToolsCreateAssistantUsagePolicyService } from '@app/tools/assistant-usage-policy/application/create/tools-create-assistant-usage-policy.service.js';
import { ToolsFindAssistantUsagePolicyByIdService } from '@app/tools/assistant-usage-policy/application/find/tools-find-assistant-usage-policy-by-id.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateAssistantUsagePolicyHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateAssistantUsagePolicyService,
    private readonly findByIdService: ToolsFindAssistantUsagePolicyByIdService,
  ) {}

  @EmitEvent('tools.assistantUsagePolicy.created')
  @ApplySchema({ schema: ToolsAssistantUsagePolicyFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateAssistantUsagePolicyInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsagePolicy> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
