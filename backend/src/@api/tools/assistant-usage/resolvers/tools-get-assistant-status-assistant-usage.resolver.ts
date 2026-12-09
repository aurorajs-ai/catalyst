/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAssistantStatus } from '@api/graphql.js';
import { ToolsGetAssistantStatusAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistant.ask')
export class ToolsGetAssistantStatusAssistantUsageResolver {
  constructor(private readonly handler: ToolsGetAssistantStatusAssistantUsageHandler) {}

  @Query('toolsGetAssistantStatusAssistantUsage')
  async main(): Promise<ToolsAssistantStatus> {
    return await this.handler.main();
  }
}
