/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersion } from '@api/graphql.js';
import { ToolsGetAgentVersionsService } from '@app/tools/agent-version/application/get/tools-get-agent-versions.service.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentVersionsHandler {
  constructor(private readonly getService: ToolsGetAgentVersionsService) {}

  @Format(ToolsAgentVersionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentVersion[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
