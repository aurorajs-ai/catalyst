/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersion } from '@api/graphql.js';
import { ToolsFindAgentVersionService } from '@app/tools/agent-version/application/find/tools-find-agent-version.service.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentVersionHandler {
  constructor(private readonly findService: ToolsFindAgentVersionService) {}

  @Format(ToolsAgentVersionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentVersion> {
    const agentVersion = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!agentVersion) {
      throw new NotFoundException(`ToolsAgentVersion not found`);
    }

    return agentVersion;
  }
}
