/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-conversation.aurora.yaml
 */
import { ToolsUpdateAssistantConversationByIdInput } from '@api/graphql.js';
import { ToolsReportAssistantActionAssistantConversationHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantConversation.update')
export class ToolsReportAssistantActionAssistantConversationResolver {
  constructor(private readonly handler: ToolsReportAssistantActionAssistantConversationHandler) {}

  @Mutation('toolsReportAssistantActionAssistantConversation')
  async main(
    @Args('payload') payload: ToolsUpdateAssistantConversationByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
