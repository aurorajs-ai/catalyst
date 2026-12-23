/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCase } from '@api/graphql.js';
import { ToolsDrizzleAgentCaseRepository } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentCaseByIdService {
  constructor(private readonly repository: ToolsDrizzleAgentCaseRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCase> {
    const agentCase = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return agentCase;
  }
}
