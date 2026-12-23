/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCase } from '@api/graphql.js';
import { ToolsDeleteAgentCaseByIdHandler } from '@app/tools/agent-case/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentCase.delete')
export class ToolsDeleteAgentCaseByIdResolver {
  constructor(private readonly handler: ToolsDeleteAgentCaseByIdHandler) {}

  @Mutation('toolsDeleteAgentCaseById')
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
