/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { IamAccount, ToolsCreateAssistantCaseInput } from '@api/graphql.js';
import { ToolsCreateAssistantCaseAssistantConversationHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

// The handler also requires `tools.agentCase.load`.
@Resolver()
@Auth('tools.assistantConversation.get')
export class ToolsCreateAssistantCaseAssistantConversationResolver {
  constructor(private readonly handler: ToolsCreateAssistantCaseAssistantConversationHandler) {}

  @Mutation('toolsCreateAssistantCaseAssistantConversation')
  async main(
    @Args('payload') payload: ToolsCreateAssistantCaseInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
  ): Promise<string> {
    return await this.handler.main(payload, currentAccount.dPermissions.all, { timezone });
  }
}
