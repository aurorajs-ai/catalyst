/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgent } from '@api/graphql.js';
import { ToolsGetUsageAgentHandler } from '@app/tools/agent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agent.get')
export class ToolsGetUsageAgentResolver {
  constructor(private readonly handler: ToolsGetUsageAgentHandler) {}

  @Query('toolsGetUsageAgent')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgent[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
