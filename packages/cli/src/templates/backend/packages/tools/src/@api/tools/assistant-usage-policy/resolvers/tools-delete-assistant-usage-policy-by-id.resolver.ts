/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy } from '@api/graphql.js';
import { ToolsDeleteAssistantUsagePolicyByIdHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsagePolicy.delete')
export class ToolsDeleteAssistantUsagePolicyByIdResolver {
  constructor(private readonly handler: ToolsDeleteAssistantUsagePolicyByIdHandler) {}

  @Mutation('toolsDeleteAssistantUsagePolicyById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAssistantUsagePolicy> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
