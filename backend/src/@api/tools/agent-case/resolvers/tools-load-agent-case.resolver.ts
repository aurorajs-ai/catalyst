/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsLoadAgentCaseInput } from '@api/graphql.js';
import { ToolsLoadAgentCaseHandler } from '@app/tools/agent-case/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentCase.load')
export class ToolsLoadAgentCaseResolver {
  constructor(private readonly handler: ToolsLoadAgentCaseHandler) {}

  @Mutation('toolsLoadAgentCase')
  async main(
    @Args('payload') payload: ToolsLoadAgentCaseInput,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, { timezone });
  }
}
