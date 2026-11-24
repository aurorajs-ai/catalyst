/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy, ToolsUpdateAssistantUsagePoliciesInput } from '@api/graphql.js';
import { ToolsUpdateAssistantUsagePoliciesHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsagePolicy.update')
export class ToolsUpdateAssistantUsagePoliciesResolver {
  constructor(private readonly handler: ToolsUpdateAssistantUsagePoliciesHandler) {}

  @Mutation('toolsUpdateAssistantUsagePolicies')
  async main(
    @Args('payload') payload: ToolsUpdateAssistantUsagePoliciesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsAssistantUsagePolicy[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
