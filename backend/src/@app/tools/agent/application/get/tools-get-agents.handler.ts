/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgent } from '@api/graphql.js';
import { ToolsGetAgentsService } from '@app/tools/agent/application/get/tools-get-agents.service.js';
import { ToolsAgentFieldSchema } from '@app/tools/agent/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentsHandler {
  constructor(private readonly getService: ToolsGetAgentsService) {}

  @Format(ToolsAgentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgent[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
