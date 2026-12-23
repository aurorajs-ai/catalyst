/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrection } from '@api/graphql.js';
import { ToolsGetAgentCorrectionsHandler } from '@app/tools/agent-correction/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentCorrection.get')
export class ToolsGetAgentCorrectionsResolver {
  constructor(private readonly handler: ToolsGetAgentCorrectionsHandler) {}

  @Query('toolsGetAgentCorrections')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentCorrection[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
