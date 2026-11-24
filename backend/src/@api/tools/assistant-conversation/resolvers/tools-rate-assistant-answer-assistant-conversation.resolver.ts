/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { IamAccount, ToolsRateAssistantAnswerInput } from '@api/graphql.js';
import { ToolsRateAssistantAnswerAssistantConversationHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistant.ask')
export class ToolsRateAssistantAnswerAssistantConversationResolver {
  constructor(private readonly handler: ToolsRateAssistantAnswerAssistantConversationHandler) {}

  // The turn is the caller's own: the account comes from the token, never from the payload.
  @Mutation('toolsRateAssistantAnswerAssistantConversation')
  async main(
    @Args('payload') payload: ToolsRateAssistantAnswerInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, currentAccount.id, { timezone });
  }
}
