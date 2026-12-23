/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCase } from '@api/graphql.js';
import { ToolsDrizzleAgentCaseRepository } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentCasesService {
  constructor(private readonly repository: ToolsDrizzleAgentCaseRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCase[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
