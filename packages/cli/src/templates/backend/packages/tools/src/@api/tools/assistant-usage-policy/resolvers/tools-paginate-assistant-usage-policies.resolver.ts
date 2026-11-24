/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAssistantUsagePoliciesHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsagePolicy.get')
export class ToolsPaginateAssistantUsagePoliciesResolver {
  constructor(private readonly handler: ToolsPaginateAssistantUsagePoliciesHandler) {}

  @Query('toolsPaginateAssistantUsagePolicies')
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
