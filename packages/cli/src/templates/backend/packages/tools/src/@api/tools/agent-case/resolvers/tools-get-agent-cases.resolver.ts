/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCase } from '@api/graphql.js';
import { ToolsGetAgentCasesHandler } from '@app/tools/agent-case/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentCase.get')
export class ToolsGetAgentCasesResolver {
  constructor(private readonly handler: ToolsGetAgentCasesHandler) {}

  @Query('toolsGetAgentCases')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentCase[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
