/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrection } from '@api/graphql.js';
import { ToolsDrizzleAgentCorrectionRepository } from '@app/tools/agent-correction/infrastructure/drizzle/tools-drizzle-agent-correction.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentCorrectionService {
  constructor(private readonly repository: ToolsDrizzleAgentCorrectionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCorrection> {
    const agentCorrection = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return agentCorrection;
  }
}
