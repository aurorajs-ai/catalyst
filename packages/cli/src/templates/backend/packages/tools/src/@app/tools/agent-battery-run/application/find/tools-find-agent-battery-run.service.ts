/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRun } from '@api/graphql.js';
import { ToolsDrizzleAgentBatteryRunRepository } from '@app/tools/agent-battery-run/infrastructure/drizzle/tools-drizzle-agent-battery-run.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAgentBatteryRunService {
  constructor(private readonly repository: ToolsDrizzleAgentBatteryRunRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentBatteryRun> {
    const agentBatteryRun = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return agentBatteryRun;
  }
}
