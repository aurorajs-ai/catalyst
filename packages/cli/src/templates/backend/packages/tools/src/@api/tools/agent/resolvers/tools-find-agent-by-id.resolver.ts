/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgent } from '@api/graphql.js';
import { ToolsFindAgentByIdHandler } from '@app/tools/agent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agent.get')
export class ToolsFindAgentByIdResolver {
  constructor(private readonly handler: ToolsFindAgentByIdHandler) {}

  @Query('toolsFindAgentById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgent> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
