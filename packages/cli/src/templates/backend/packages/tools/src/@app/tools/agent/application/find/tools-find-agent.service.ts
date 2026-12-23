/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgent } from '@api/graphql.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentService {
  constructor(private readonly repository: ToolsDrizzleAgentRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgent> {
    const agent = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return agent;
  }
}
