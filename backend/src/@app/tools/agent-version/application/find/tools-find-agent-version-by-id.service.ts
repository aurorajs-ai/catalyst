/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersion } from '@api/graphql.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentVersionByIdService {
  constructor(private readonly repository: ToolsDrizzleAgentVersionRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentVersion> {
    const agentVersion = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return agentVersion;
  }
}
