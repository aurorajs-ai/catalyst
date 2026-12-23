/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivation } from '@api/graphql.js';
import { ToolsFindAgentActivationByIdHandler } from '@app/tools/agent-activation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentActivation.get')
export class ToolsFindAgentActivationByIdResolver {
  constructor(private readonly handler: ToolsFindAgentActivationByIdHandler) {}

  @Query('toolsFindAgentActivationById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentActivation> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
