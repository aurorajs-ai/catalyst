/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsAssistantConversation } from '@api/graphql.js';
import { ToolsFindAssistantConversationService } from '@app/tools/assistant-conversation/application/find/tools-find-assistant-conversation.service.js';
import { ToolsAssistantConversationFieldSchema } from '@app/tools/assistant-conversation/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAssistantConversationHandler {
  constructor(private readonly findService: ToolsFindAssistantConversationService) {}

  @Format(ToolsAssistantConversationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantConversation> {
    const assistantConversation = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!assistantConversation) {
      throw new NotFoundException(`ToolsAssistantConversation not found`);
    }

    return assistantConversation;
  }
}
