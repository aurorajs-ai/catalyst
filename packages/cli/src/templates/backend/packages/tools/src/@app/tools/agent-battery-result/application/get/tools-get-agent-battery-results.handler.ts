/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryResult } from '@api/graphql.js';
import { ToolsGetAgentBatteryResultsService } from '@app/tools/agent-battery-result/application/get/tools-get-agent-battery-results.service.js';
import { ToolsAgentBatteryResultFieldSchema } from '@app/tools/agent-battery-result/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentBatteryResultsHandler {
  constructor(private readonly getService: ToolsGetAgentBatteryResultsService) {}

  @Format(ToolsAgentBatteryResultFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentBatteryResult[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
