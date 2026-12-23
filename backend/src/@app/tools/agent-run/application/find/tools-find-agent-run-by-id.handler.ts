/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRun } from '@api/graphql.js';
import { ToolsFindAgentRunByIdService } from '@app/tools/agent-run/application/find/tools-find-agent-run-by-id.service.js';
import { ToolsAgentRunFieldSchema } from '@app/tools/agent-run/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentRunByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAgentRunByIdService) {}

  @Format(ToolsAgentRunFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentRun> {
    const agentRun = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!agentRun) {
      throw new NotFoundException(`ToolsAgentRun with id: ${id}, not found`);
    }

    return agentRun;
  }
}
