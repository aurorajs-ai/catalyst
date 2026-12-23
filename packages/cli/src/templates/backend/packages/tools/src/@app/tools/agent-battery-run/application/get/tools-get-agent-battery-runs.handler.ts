/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRun } from '@api/graphql.js';
import { ToolsGetAgentBatteryRunsService } from '@app/tools/agent-battery-run/application/get/tools-get-agent-battery-runs.service.js';
import { ToolsAgentBatteryRunFieldSchema } from '@app/tools/agent-battery-run/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentBatteryRunsHandler {
  constructor(private readonly getService: ToolsGetAgentBatteryRunsService) {}

  @Format(ToolsAgentBatteryRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentBatteryRun[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
