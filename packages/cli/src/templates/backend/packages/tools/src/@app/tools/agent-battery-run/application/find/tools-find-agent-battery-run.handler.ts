/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRun } from '@api/graphql.js';
import { ToolsFindAgentBatteryRunService } from '@app/tools/agent-battery-run/application/find/tools-find-agent-battery-run.service.js';
import { ToolsAgentBatteryRunFieldSchema } from '@app/tools/agent-battery-run/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentBatteryRunHandler {
  constructor(private readonly findService: ToolsFindAgentBatteryRunService) {}

  @Format(ToolsAgentBatteryRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentBatteryRun> {
    const agentBatteryRun = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!agentBatteryRun) {
      throw new NotFoundException(`ToolsAgentBatteryRun not found`);
    }

    return agentBatteryRun;
  }
}
