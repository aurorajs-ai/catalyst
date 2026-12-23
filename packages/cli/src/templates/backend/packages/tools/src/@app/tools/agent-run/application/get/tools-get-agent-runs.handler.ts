/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRun } from '@api/graphql.js';
import { ToolsGetAgentRunsService } from '@app/tools/agent-run/application/get/tools-get-agent-runs.service.js';
import { ToolsAgentRunFieldSchema } from '@app/tools/agent-run/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentRunsHandler {
  constructor(private readonly getService: ToolsGetAgentRunsService) {}

  @Format(ToolsAgentRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentRun[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
