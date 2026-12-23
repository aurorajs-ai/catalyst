/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRun } from '@api/graphql.js';
import { ToolsDrizzleAgentRunRepository } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentRunService {
  constructor(private readonly repository: ToolsDrizzleAgentRunRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentRun> {
    const agentRun = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return agentRun;
  }
}
