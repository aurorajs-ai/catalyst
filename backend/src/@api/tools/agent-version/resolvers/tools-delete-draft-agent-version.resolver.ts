/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsUpdateAgentVersionByIdInput } from '@api/graphql.js';
import { ToolsDeleteDraftAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentVersion.delete')
export class ToolsDeleteDraftAgentVersionResolver {
  constructor(private readonly handler: ToolsDeleteDraftAgentVersionHandler) {}

  @Mutation('toolsDeleteDraftAgentVersion')
  async main(
    @Args('payload') payload: ToolsUpdateAgentVersionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
