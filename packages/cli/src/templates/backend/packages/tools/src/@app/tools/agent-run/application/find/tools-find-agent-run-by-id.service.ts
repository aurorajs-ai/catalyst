/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRun } from '@api/graphql.js';
import { ToolsDrizzleAgentRunRepository } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentRunByIdService {
  constructor(private readonly repository: ToolsDrizzleAgentRunRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentRun> {
    const agentRun = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return agentRun;
  }
}
