/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryResult } from '@api/graphql.js';
import { ToolsFindAgentBatteryResultByIdHandler } from '@app/tools/agent-battery-result/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentBatteryResult.get')
export class ToolsFindAgentBatteryResultByIdResolver {
  constructor(private readonly handler: ToolsFindAgentBatteryResultByIdHandler) {}

  @Query('toolsFindAgentBatteryResultById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentBatteryResult> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
