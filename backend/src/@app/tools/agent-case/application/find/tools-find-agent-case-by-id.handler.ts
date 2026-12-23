/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCase } from '@api/graphql.js';
import { ToolsFindAgentCaseByIdService } from '@app/tools/agent-case/application/find/tools-find-agent-case-by-id.service.js';
import { ToolsAgentCaseFieldSchema } from '@app/tools/agent-case/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentCaseByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAgentCaseByIdService) {}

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

    return agentCase;
  }
}
