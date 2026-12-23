/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersion } from '@api/graphql.js';
import { ToolsFindAgentVersionByIdService } from '@app/tools/agent-version/application/find/tools-find-agent-version-by-id.service.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentVersionByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAgentVersionByIdService) {}

  @Format(ToolsAgentVersionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentVersion> {
    const agentVersion = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!agentVersion) {
      throw new NotFoundException(`ToolsAgentVersion with id: ${id}, not found`);
    }

    return agentVersion;
  }
}
