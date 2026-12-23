/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentBatteryResultsHandler } from '@app/tools/agent-battery-result/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentBatteryResult.get')
export class ToolsPaginateAgentBatteryResultsResolver {
  constructor(private readonly handler: ToolsPaginateAgentBatteryResultsHandler) {}

  @Query('toolsPaginateAgentBatteryResults')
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
