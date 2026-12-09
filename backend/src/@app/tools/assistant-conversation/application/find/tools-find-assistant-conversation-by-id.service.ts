/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsAssistantConversation } from '@api/graphql.js';
import { ToolsDrizzleAssistantConversationRepository } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindAssistantConversationByIdService {
  constructor(private readonly repository: ToolsDrizzleAssistantConversationRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAssistantConversation> {
    const assistantConversation = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return assistantConversation;
  }
}
