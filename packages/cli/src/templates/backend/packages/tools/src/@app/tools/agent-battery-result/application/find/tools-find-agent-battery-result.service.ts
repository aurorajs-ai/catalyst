/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryResult } from '@api/graphql.js';
import { ToolsDrizzleAgentBatteryResultRepository } from '@app/tools/agent-battery-result/infrastructure/drizzle/tools-drizzle-agent-battery-result.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentBatteryResultService {
  constructor(private readonly repository: ToolsDrizzleAgentBatteryResultRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentBatteryResult> {
    const agentBatteryResult = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return agentBatteryResult;
  }
}
