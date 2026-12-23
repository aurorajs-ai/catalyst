/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryResult } from '@api/graphql.js';
import { ToolsFindAgentBatteryResultService } from '@app/tools/agent-battery-result/application/find/tools-find-agent-battery-result.service.js';
import { ToolsAgentBatteryResultFieldSchema } from '@app/tools/agent-battery-result/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentBatteryResultHandler {
  constructor(private readonly findService: ToolsFindAgentBatteryResultService) {}

  @Format(ToolsAgentBatteryResultFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentBatteryResult> {
    const agentBatteryResult = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!agentBatteryResult) {
      throw new NotFoundException(`ToolsAgentBatteryResult not found`);
    }

    return agentBatteryResult;
  }
}
