/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgent } from '@api/graphql.js';
import { ToolsFindAgentByIdService } from '@app/tools/agent/application/find/tools-find-agent-by-id.service.js';
import { ToolsAgentFieldSchema } from '@app/tools/agent/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAgentByIdService) {}

  @Format(ToolsAgentFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgent> {
    const agent = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!agent) {
      throw new NotFoundException(`ToolsAgent with id: ${id}, not found`);
    }

    return agent;
  }
}
