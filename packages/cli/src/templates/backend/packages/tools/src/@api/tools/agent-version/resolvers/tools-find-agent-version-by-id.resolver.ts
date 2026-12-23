/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersion } from '@api/graphql.js';
import { ToolsFindAgentVersionByIdHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentVersion.get')
export class ToolsFindAgentVersionByIdResolver {
  constructor(private readonly handler: ToolsFindAgentVersionByIdHandler) {}

  @Query('toolsFindAgentVersionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentVersion> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
