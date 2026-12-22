/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryResult } from '@api/graphql.js';
import { ToolsGetAgentBatteryResultsHandler } from '@app/tools/agent-battery-result/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentBatteryResult.get')
export class ToolsGetAgentBatteryResultsResolver {
  constructor(private readonly handler: ToolsGetAgentBatteryResultsHandler) {}

  @Query('toolsGetAgentBatteryResults')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentBatteryResult[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
