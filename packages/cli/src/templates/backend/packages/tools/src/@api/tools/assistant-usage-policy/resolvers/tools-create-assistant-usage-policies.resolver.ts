/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsCreateAssistantUsagePolicyInput } from '@api/graphql.js';
import { ToolsCreateAssistantUsagePoliciesHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsagePolicy.create')
export class ToolsCreateAssistantUsagePoliciesResolver {
  constructor(private readonly handler: ToolsCreateAssistantUsagePoliciesHandler) {}

  @Mutation('toolsCreateAssistantUsagePolicies')
  async main(
    @Args('payload') payload: ToolsCreateAssistantUsagePolicyInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
