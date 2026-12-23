/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryComparison } from '@api/graphql.js';
import { ToolsGetComparisonAgentBatteryResultHandler } from '@app/tools/agent-battery-result/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentBatteryResult.get')
export class ToolsGetComparisonAgentBatteryResultResolver {
  constructor(private readonly handler: ToolsGetComparisonAgentBatteryResultHandler) {}

  @Query('toolsGetComparisonAgentBatteryResult')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentBatteryComparison> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
