/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrection } from '@api/graphql.js';
import { ToolsFindAgentCorrectionService } from '@app/tools/agent-correction/application/find/tools-find-agent-correction.service.js';
import { ToolsAgentCorrectionFieldSchema } from '@app/tools/agent-correction/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentCorrectionHandler {
  constructor(private readonly findService: ToolsFindAgentCorrectionService) {}

  @Format(ToolsAgentCorrectionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCorrection> {
    const agentCorrection = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!agentCorrection) {
      throw new NotFoundException(`ToolsAgentCorrection not found`);
    }

    return agentCorrection;
  }
}
