/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRun } from '@api/graphql.js';
import { ToolsFindAgentBatteryRunHandler } from '@app/tools/agent-battery-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentBatteryRun.get')
export class ToolsFindAgentBatteryRunResolver {
  constructor(private readonly handler: ToolsFindAgentBatteryRunHandler) {}

  @Query('toolsFindAgentBatteryRun')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentBatteryRun> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
