/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy } from '@api/graphql.js';
import { ToolsDeleteAssistantUsagePolicyByIdService } from '@app/tools/assistant-usage-policy/application/delete/tools-delete-assistant-usage-policy-by-id.service.js';
import { ToolsFindAssistantUsagePolicyByIdService } from '@app/tools/assistant-usage-policy/application/find/tools-find-assistant-usage-policy-by-id.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteAssistantUsagePolicyByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteAssistantUsagePolicyByIdService,
    private readonly findByIdService: ToolsFindAssistantUsagePolicyByIdService,
  ) {}

  @EmitEvent('tools.assistantUsagePolicy.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return assistantUsagePolicy;
  }
}
