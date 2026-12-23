/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgent } from '@api/graphql.js';
import { ToolsFindAgentService } from '@app/tools/agent/application/find/tools-find-agent.service.js';
import { ToolsAgentFieldSchema } from '@app/tools/agent/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentHandler {
  constructor(private readonly findService: ToolsFindAgentService) {}

  @Format(ToolsAgentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgent> {
    const agent = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!agent) {
      throw new NotFoundException(`ToolsAgent not found`);
    }

    return agent;
  }
}
