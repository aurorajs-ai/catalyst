/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsAssistantConversation } from '@api/graphql.js';
import { ToolsFindAssistantConversationByIdHandler } from '@app/tools/assistant-conversation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantConversation.get')
export class ToolsFindAssistantConversationByIdResolver {
  constructor(private readonly handler: ToolsFindAssistantConversationByIdHandler) {}

  @Query('toolsFindAssistantConversationById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAssistantConversation> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
