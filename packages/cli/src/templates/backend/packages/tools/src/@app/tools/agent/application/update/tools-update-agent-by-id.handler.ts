/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgent, ToolsUpdateAgentByIdInput } from '@api/graphql.js';
import { ToolsFindAgentByIdService } from '@app/tools/agent/application/find/tools-find-agent-by-id.service.js';
import { ToolsUpdateAgentByIdService } from '@app/tools/agent/application/update/tools-update-agent-by-id.service.js';
import {
  ToolsAgentFieldSchema,
  toolsAgentSettingsNegative,
} from '@app/tools/agent/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateAgentByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateAgentByIdService,
    private readonly findByIdService: ToolsFindAgentByIdService,
  ) {}

  @EmitEvent('tools.agent.updated')
  @ApplySchema({ schema: ToolsAgentFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateAgentByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgent> {
    // #region AI customizations
    // No type handler enforces the `unsigned` of the YAML.
    if ((payload.threshold ?? 0) < 0 || (payload.monthlyTokenLimit ?? 0) < 0) {
      throw toolsAgentSettingsNegative();
    }
    // #endregion

    const agent = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!agent) {
      throw new NotFoundException(`ToolsAgent with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, agent);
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
