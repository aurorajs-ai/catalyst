/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsAgentMajor } from '@api/graphql.js';
import { ToolsFindAgentMajorByIdService } from '@app/tools/agent-major/application/find/tools-find-agent-major-by-id.service.js';
import { ToolsAgentMajorFieldSchema } from '@app/tools/agent-major/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentMajorByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAgentMajorByIdService) {}

  @Format(ToolsAgentMajorFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentMajor> {
    const agentMajor = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!agentMajor) {
      throw new NotFoundException(`ToolsAgentMajor with id: ${id}, not found`);
    }

    return agentMajor;
  }
}
