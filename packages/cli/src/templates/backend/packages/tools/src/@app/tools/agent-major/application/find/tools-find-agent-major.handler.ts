/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsAgentMajor } from '@api/graphql.js';
import { ToolsFindAgentMajorService } from '@app/tools/agent-major/application/find/tools-find-agent-major.service.js';
import { ToolsAgentMajorFieldSchema } from '@app/tools/agent-major/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentMajorHandler {
  constructor(private readonly findService: ToolsFindAgentMajorService) {}

  @Format(ToolsAgentMajorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentMajor> {
    const agentMajor = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!agentMajor) {
      throw new NotFoundException(`ToolsAgentMajor not found`);
    }

    return agentMajor;
  }
}
