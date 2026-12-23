/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivation } from '@api/graphql.js';
import { ToolsFindAgentActivationByIdService } from '@app/tools/agent-activation/application/find/tools-find-agent-activation-by-id.service.js';
import { ToolsAgentActivationFieldSchema } from '@app/tools/agent-activation/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentActivationByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAgentActivationByIdService) {}

  @Format(ToolsAgentActivationFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentActivation> {
    const agentActivation = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!agentActivation) {
      throw new NotFoundException(`ToolsAgentActivation with id: ${id}, not found`);
    }

    return agentActivation;
  }
}
