import { ToolsCreateAssistantConversationInput } from '@api/graphql.js';
import { ToolsDrizzleAssistantConversationRepository } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * Stores one turn of the assistant. The generated create operations are excluded on purpose: only
 * the ask handler writes turns, and it builds the row from the token's account, never from a payload.
 */
@Injectable()
export class ToolsCreateAssistantTurnService {
  constructor(private readonly repository: ToolsDrizzleAssistantConversationRepository) {}

  async main(
    turn: ToolsCreateAssistantConversationInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(turn, { createOptions: handlerMeta?.repositoryOptions });
  }
}
