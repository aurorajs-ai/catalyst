/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { IamAccount, ToolsReportAssistantActionInput } from '@api/graphql.js';
import { ToolsReportAssistantActionAssistantConversationHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistant.ask')
export class ToolsReportAssistantActionAssistantConversationResolver {
  constructor(private readonly handler: ToolsReportAssistantActionAssistantConversationHandler) {}

  // The turn is the caller's own: the account comes from the token, never from the payload.
  @Mutation('toolsReportAssistantActionAssistantConversation')
  async main(
    @Args('payload') payload: ToolsReportAssistantActionInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, currentAccount.id, { timezone });
  }
}
