/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRun } from '@api/graphql.js';
import { ToolsFindAgentRunService } from '@app/tools/agent-run/application/find/tools-find-agent-run.service.js';
import { ToolsAgentRunFieldSchema } from '@app/tools/agent-run/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentRunHandler {
  constructor(private readonly findService: ToolsFindAgentRunService) {}

  @Format(ToolsAgentRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentRun> {
    const agentRun = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!agentRun) {
      throw new NotFoundException(`ToolsAgentRun not found`);
    }

    return agentRun;
  }
}
