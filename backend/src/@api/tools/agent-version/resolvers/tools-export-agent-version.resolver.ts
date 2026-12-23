/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersionFile } from '@api/graphql.js';
import { ToolsExportAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentVersion.export')
export class ToolsExportAgentVersionResolver {
  constructor(private readonly handler: ToolsExportAgentVersionHandler) {}

  @Query('toolsExportAgentVersion')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentVersionFile> {
    return await this.handler.main(id, constraint, { timezone });
  }
}
