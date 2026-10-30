/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-usage.aurora.yaml
 */
import { ToolsAssistantUsage } from '@api/graphql.js';
import { ToolsGetAssistantStatusAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsage.get')
export class ToolsGetAssistantStatusAssistantUsageResolver {
  constructor(private readonly handler: ToolsGetAssistantStatusAssistantUsageHandler) {}

  @Query('toolsGetAssistantStatusAssistantUsage')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAssistantUsage[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
