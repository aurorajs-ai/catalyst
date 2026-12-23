/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersion, ToolsImportAgentVersionInput } from '@api/graphql.js';
import { ToolsImportAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentVersion.import')
export class ToolsImportAgentVersionResolver {
  constructor(private readonly handler: ToolsImportAgentVersionHandler) {}

  @Mutation('toolsImportAgentVersion')
  async main(
    @Args('payload') payload: ToolsImportAgentVersionInput,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentVersion> {
    return await this.handler.main(payload, { timezone });
  }
}
