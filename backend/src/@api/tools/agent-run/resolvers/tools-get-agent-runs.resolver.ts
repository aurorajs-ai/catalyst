/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRun } from '@api/graphql.js';
import { ToolsGetAgentRunsHandler } from '@app/tools/agent-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentRun.get')
export class ToolsGetAgentRunsResolver {
  constructor(private readonly handler: ToolsGetAgentRunsHandler) {}

  @Query('toolsGetAgentRuns')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentRun[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
