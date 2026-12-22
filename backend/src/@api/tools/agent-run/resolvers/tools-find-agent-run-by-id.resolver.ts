/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRun } from '@api/graphql.js';
import { ToolsFindAgentRunByIdHandler } from '@app/tools/agent-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentRun.get')
export class ToolsFindAgentRunByIdResolver {
  constructor(private readonly handler: ToolsFindAgentRunByIdHandler) {}

  @Query('toolsFindAgentRunById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentRun> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
