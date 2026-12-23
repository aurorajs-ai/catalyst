/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgent, ToolsUpdateAgentByIdInput } from '@api/graphql.js';
import { ToolsUpdateAgentByIdHandler } from '@app/tools/agent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agent.update')
export class ToolsUpdateAgentByIdResolver {
  constructor(private readonly handler: ToolsUpdateAgentByIdHandler) {}

  @Mutation('toolsUpdateAgentById')
  async main(
    @Args('payload') payload: ToolsUpdateAgentByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgent> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
