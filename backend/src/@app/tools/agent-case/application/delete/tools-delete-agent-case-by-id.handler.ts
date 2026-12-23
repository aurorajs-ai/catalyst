/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCase } from '@api/graphql.js';
import { ToolsDeleteAgentCaseByIdService } from '@app/tools/agent-case/application/delete/tools-delete-agent-case-by-id.service.js';
import { ToolsFindAgentCaseByIdService } from '@app/tools/agent-case/application/find/tools-find-agent-case-by-id.service.js';
import { ToolsAgentCaseFieldSchema } from '@app/tools/agent-case/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteAgentCaseByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteAgentCaseByIdService,
    private readonly findByIdService: ToolsFindAgentCaseByIdService,
  ) {}

  @EmitEvent('tools.agentCase.deleted')
  @Format(ToolsAgentCaseFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCase> {
    const agentCase = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!agentCase) {
      throw new NotFoundException(`ToolsAgentCase with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return agentCase;
  }
}
