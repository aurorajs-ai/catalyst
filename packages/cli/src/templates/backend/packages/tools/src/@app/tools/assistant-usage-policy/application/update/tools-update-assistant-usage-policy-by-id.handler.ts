/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import {
  ToolsAssistantUsagePolicy,
  ToolsUpdateAssistantUsagePolicyByIdInput,
} from '@api/graphql.js';
import { ToolsFindAssistantUsagePolicyByIdService } from '@app/tools/assistant-usage-policy/application/find/tools-find-assistant-usage-policy-by-id.service.js';
import { ToolsUpdateAssistantUsagePolicyByIdService } from '@app/tools/assistant-usage-policy/application/update/tools-update-assistant-usage-policy-by-id.service.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateAssistantUsagePolicyByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateAssistantUsagePolicyByIdService,
    private readonly findByIdService: ToolsFindAssistantUsagePolicyByIdService,
  ) {}

  @EmitEvent('tools.assistantUsagePolicy.updated')
  @ApplySchema({ schema: ToolsAssistantUsagePolicyFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateAssistantUsagePolicyByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantUsagePolicy> {
    const assistantUsagePolicy = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!assistantUsagePolicy) {
      throw new NotFoundException(`ToolsAssistantUsagePolicy with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, assistantUsagePolicy);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
