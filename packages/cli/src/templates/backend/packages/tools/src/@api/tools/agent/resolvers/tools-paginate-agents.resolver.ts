/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentsHandler } from '@app/tools/agent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agent.get')
export class ToolsPaginateAgentsResolver {
  constructor(private readonly handler: ToolsPaginateAgentsHandler) {}

  @Query('toolsPaginateAgents')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
