/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCase } from '@api/graphql.js';
import { ToolsFindAgentCaseByIdHandler } from '@app/tools/agent-case/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentCase.get')
export class ToolsFindAgentCaseByIdResolver {
  constructor(private readonly handler: ToolsFindAgentCaseByIdHandler) {}

  @Query('toolsFindAgentCaseById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentCase> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
