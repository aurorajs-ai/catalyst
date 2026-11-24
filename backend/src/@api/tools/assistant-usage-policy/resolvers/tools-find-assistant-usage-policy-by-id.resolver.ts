/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { ToolsAssistantUsagePolicy } from '@api/graphql.js';
import { ToolsFindAssistantUsagePolicyByIdHandler } from '@app/tools/assistant-usage-policy/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsagePolicy.get')
export class ToolsFindAssistantUsagePolicyByIdResolver {
  constructor(private readonly handler: ToolsFindAssistantUsagePolicyByIdHandler) {}

  @Query('toolsFindAssistantUsagePolicyById')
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
