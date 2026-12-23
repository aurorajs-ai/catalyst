/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentBatteryRunsHandler } from '@app/tools/agent-battery-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentBatteryRun.get')
export class ToolsPaginateAgentBatteryRunsResolver {
  constructor(private readonly handler: ToolsPaginateAgentBatteryRunsHandler) {}

  @Query('toolsPaginateAgentBatteryRuns')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
