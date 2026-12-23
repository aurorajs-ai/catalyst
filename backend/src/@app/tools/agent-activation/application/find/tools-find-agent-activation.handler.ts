/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivation } from '@api/graphql.js';
import { ToolsFindAgentActivationService } from '@app/tools/agent-activation/application/find/tools-find-agent-activation.service.js';
import { ToolsAgentActivationFieldSchema } from '@app/tools/agent-activation/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentActivationHandler {
  constructor(private readonly findService: ToolsFindAgentActivationService) {}

  @Format(ToolsAgentActivationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentActivation> {
    const agentActivation = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!agentActivation) {
      throw new NotFoundException(`ToolsAgentActivation not found`);
    }

    return agentActivation;
  }
}
