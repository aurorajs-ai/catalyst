/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrection } from '@api/graphql.js';
import { ToolsFindAgentCorrectionByIdService } from '@app/tools/agent-correction/application/find/tools-find-agent-correction-by-id.service.js';
import { ToolsAgentCorrectionFieldSchema } from '@app/tools/agent-correction/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentCorrectionByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAgentCorrectionByIdService) {}

  @Format(ToolsAgentCorrectionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCorrection> {
    const agentCorrection = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!agentCorrection) {
      throw new NotFoundException(`ToolsAgentCorrection with id: ${id}, not found`);
    }

    return agentCorrection;
  }
}
