/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRun } from '@api/graphql.js';
import { ToolsFindAgentBatteryRunByIdService } from '@app/tools/agent-battery-run/application/find/tools-find-agent-battery-run-by-id.service.js';
import { ToolsAgentBatteryRunFieldSchema } from '@app/tools/agent-battery-run/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentBatteryRunByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAgentBatteryRunByIdService) {}

  @Format(ToolsAgentBatteryRunFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentBatteryRun> {
    const agentBatteryRun = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!agentBatteryRun) {
      throw new NotFoundException(`ToolsAgentBatteryRun with id: ${id}, not found`);
    }

    return agentBatteryRun;
  }
}
