/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsAgentMajor } from '@api/graphql.js';
import { ToolsGetAgentMajorsService } from '@app/tools/agent-major/application/get/tools-get-agent-majors.service.js';
import { ToolsAgentMajorFieldSchema } from '@app/tools/agent-major/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentMajorsHandler {
  constructor(private readonly getService: ToolsGetAgentMajorsService) {}

  @Format(ToolsAgentMajorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentMajor[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
