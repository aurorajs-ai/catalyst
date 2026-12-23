/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentCorrectionsHandler } from '@app/tools/agent-correction/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentCorrection.get')
export class ToolsPaginateAgentCorrectionsResolver {
  constructor(private readonly handler: ToolsPaginateAgentCorrectionsHandler) {}

  @Query('toolsPaginateAgentCorrections')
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
