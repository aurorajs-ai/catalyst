/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCase } from '@api/graphql.js';
import { ToolsFindAgentCaseService } from '@app/tools/agent-case/application/find/tools-find-agent-case.service.js';
import { ToolsAgentCaseFieldSchema } from '@app/tools/agent-case/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentCaseHandler {
  constructor(private readonly findService: ToolsFindAgentCaseService) {}

  @Format(ToolsAgentCaseFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCase> {
    const agentCase = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!agentCase) {
      throw new NotFoundException(`ToolsAgentCase not found`);
    }

    return agentCase;
  }
}
