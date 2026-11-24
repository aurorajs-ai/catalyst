/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantUsage } from '@api/graphql.js';
import { ToolsFindAssistantUsageByIdHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsage.get')
export class ToolsFindAssistantUsageByIdResolver {
  constructor(private readonly handler: ToolsFindAssistantUsageByIdHandler) {}

  @Query('toolsFindAssistantUsageById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAssistantUsage> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
