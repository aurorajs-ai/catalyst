/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentMajorsHandler } from '@app/tools/agent-major/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentMajor.get')
export class ToolsPaginateAgentMajorsResolver {
  constructor(private readonly handler: ToolsPaginateAgentMajorsHandler) {}

  @Query('toolsPaginateAgentMajors')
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
