/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentRunsHandler } from '@app/tools/agent-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentRun.get')
export class ToolsPaginateAgentRunsResolver {
  constructor(private readonly handler: ToolsPaginateAgentRunsHandler) {}

  @Query('toolsPaginateAgentRuns')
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
