/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantUsage } from '@api/graphql.js';
import { ToolsGetAssistantUsagesHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsage.get')
export class ToolsGetAssistantUsagesResolver {
  constructor(private readonly handler: ToolsGetAssistantUsagesHandler) {}

  @Query('toolsGetAssistantUsages')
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
