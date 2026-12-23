/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrection } from '@api/graphql.js';
import { ToolsGetAgentCorrectionsService } from '@app/tools/agent-correction/application/get/tools-get-agent-corrections.service.js';
import { ToolsAgentCorrectionFieldSchema } from '@app/tools/agent-correction/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentCorrectionsHandler {
  constructor(private readonly getService: ToolsGetAgentCorrectionsService) {}

  @Format(ToolsAgentCorrectionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentCorrection[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
