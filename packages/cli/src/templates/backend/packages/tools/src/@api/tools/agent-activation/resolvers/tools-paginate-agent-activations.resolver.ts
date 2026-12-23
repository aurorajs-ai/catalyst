/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentActivationsHandler } from '@app/tools/agent-activation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentActivation.get')
export class ToolsPaginateAgentActivationsResolver {
  constructor(private readonly handler: ToolsPaginateAgentActivationsHandler) {}

  @Query('toolsPaginateAgentActivations')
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
