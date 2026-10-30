/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-usage.aurora.yaml
 */
import { ToolsUpdateAssistantUsageByIdInput } from '@api/graphql.js';
import { ToolsAskAssistantAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsage.update')
export class ToolsAskAssistantAssistantUsageResolver {
  constructor(private readonly handler: ToolsAskAssistantAssistantUsageHandler) {}

  @Mutation('toolsAskAssistantAssistantUsage')
  async main(
    @Args('payload') payload: ToolsUpdateAssistantUsageByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
