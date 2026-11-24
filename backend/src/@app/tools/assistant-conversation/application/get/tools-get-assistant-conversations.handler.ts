/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsAssistantConversation } from '@api/graphql.js';
import { ToolsGetAssistantConversationsService } from '@app/tools/assistant-conversation/application/get/tools-get-assistant-conversations.service.js';
import { ToolsAssistantConversationFieldSchema } from '@app/tools/assistant-conversation/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAssistantConversationsHandler {
  constructor(private readonly getService: ToolsGetAssistantConversationsService) {}

  @Format(ToolsAssistantConversationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantConversation[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
