/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsAssistantConversation } from '@api/graphql.js';
import { ToolsFindAssistantConversationByIdService } from '@app/tools/assistant-conversation/application/find/tools-find-assistant-conversation-by-id.service.js';
import { ToolsAssistantConversationFieldSchema } from '@app/tools/assistant-conversation/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindAssistantConversationByIdHandler {
  constructor(private readonly findByIdService: ToolsFindAssistantConversationByIdService) {}

  @Format(ToolsAssistantConversationFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantConversation> {
    const assistantConversation = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!assistantConversation) {
      throw new NotFoundException(`ToolsAssistantConversation with id: ${id}, not found`);
    }

    return assistantConversation;
  }
}
