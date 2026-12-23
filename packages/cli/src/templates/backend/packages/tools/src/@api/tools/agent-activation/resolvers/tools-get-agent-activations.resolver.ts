/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivation } from '@api/graphql.js';
import { ToolsGetAgentActivationsHandler } from '@app/tools/agent-activation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentActivation.get')
export class ToolsGetAgentActivationsResolver {
  constructor(private readonly handler: ToolsGetAgentActivationsHandler) {}

  @Query('toolsGetAgentActivations')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentActivation[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
