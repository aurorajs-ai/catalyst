import { ToolsDrizzleAssistantConversationRepository } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.repository.js';
import { Injectable } from '@nestjs/common';

export interface ToolsAssistantConversationWindowTurn {
  question: string;
  answer: string;
}

/**
 * Reads the last `size` turns of one conversation of one account, oldest first, reduced to question
 * and answer. The account is a required argument, so a window cannot be read without one; a
 * conversation of another account matches no row and looks like an empty conversation.
 */
@Injectable()
export class ToolsGetAssistantConversationWindowService {
  constructor(private readonly repository: ToolsDrizzleAssistantConversationRepository) {}

  async main(
    accountId: string,
    conversationId: string,
    size: number,
  ): Promise<ToolsAssistantConversationWindowTurn[]> {
    // `rowId` is an identity column: strictly increasing in insertion order, unlike the nullable `createdAt`.
    const newestFirst = await this.repository.get({
      queryStatement: {
        where: { accountId: { eq: accountId }, conversationId: { eq: conversationId } },
        order: [{ field: 'rowId', dir: 'desc' }],
        limit: size,
      },
    });

    return newestFirst.map(({ question, answer }) => ({ question, answer })).reverse();
  }
}
