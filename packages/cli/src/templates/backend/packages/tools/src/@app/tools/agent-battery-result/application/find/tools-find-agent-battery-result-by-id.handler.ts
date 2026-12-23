/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryResult } from '@api/graphql.js';
import { ToolsFindAgentBatteryResultByIdService } from '@app/tools/agent-battery-result/application/find/tools-find-agent-battery-result-by-id.service.js';
import { ToolsAgentBatteryResultFieldSchema } from '@app/tools/agent-battery-result/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentBatteryResultByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAgentBatteryResultByIdService) {}

  @Format(ToolsAgentBatteryResultFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentBatteryResult> {
    const agentBatteryResult = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!agentBatteryResult) {
      throw new NotFoundException(`ToolsAgentBatteryResult with id: ${id}, not found`);
    }

    return agentBatteryResult;
  }
}
