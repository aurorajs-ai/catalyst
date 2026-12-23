/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrection } from '@api/graphql.js';
import { ToolsDrizzleAgentCorrectionRepository } from '@app/tools/agent-correction/infrastructure/drizzle/tools-drizzle-agent-correction.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentCorrectionByIdService {
  constructor(private readonly repository: ToolsDrizzleAgentCorrectionRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCorrection> {
    const agentCorrection = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return agentCorrection;
  }
}
