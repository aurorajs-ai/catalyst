/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import {
  ToolsAssistantUsagePolicy,
  ToolsUpdateAssistantUsagePolicyByIdInput,
} from '@api/graphql.js';
import { ToolsUpdateAssistantUsagePolicyByIdHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsagePolicy.update')
export class ToolsUpdateAssistantUsagePolicyByIdResolver {
  constructor(private readonly handler: ToolsUpdateAssistantUsagePolicyByIdHandler) {}

  @Mutation('toolsUpdateAssistantUsagePolicyById')
  async main(
    @Args('payload') payload: ToolsUpdateAssistantUsagePolicyByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsAssistantUsagePolicy> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
