/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivation } from '@api/graphql.js';
import { ToolsDrizzleAgentActivationRepository } from '@app/tools/agent-activation/infrastructure/drizzle/tools-drizzle-agent-activation.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentActivationService {
  constructor(private readonly repository: ToolsDrizzleAgentActivationRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentActivation> {
    const agentActivation = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return agentActivation;
  }
}
