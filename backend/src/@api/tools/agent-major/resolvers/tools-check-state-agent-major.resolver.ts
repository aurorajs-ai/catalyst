/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsAgentMajor } from '@api/graphql.js';
import { ToolsCheckStateAgentMajorHandler } from '@app/tools/agent-major/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentMajor.checkState')
export class ToolsCheckStateAgentMajorResolver {
  constructor(private readonly handler: ToolsCheckStateAgentMajorHandler) {}

  @Mutation('toolsCheckStateAgentMajor')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentMajor> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
