/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRun } from '@api/graphql.js';
import { ToolsFindAgentBatteryRunByIdHandler } from '@app/tools/agent-battery-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentBatteryRun.get')
export class ToolsFindAgentBatteryRunByIdResolver {
  constructor(private readonly handler: ToolsFindAgentBatteryRunByIdHandler) {}

  @Query('toolsFindAgentBatteryRunById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentBatteryRun> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
