import { ToolsUpdateAssistantConversationByIdInput } from '@api/graphql.js';
import { ToolsDrizzleAssistantConversationRepository } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * Updates a turn only when it belongs to the given account. The account goes in as a constraint of
 * the repository's own find-first, so a turn of another account fails with the same not-found as a
 * missing id and nothing leaks about its existence. Only the given columns are written.
 */
@Injectable()
export class ToolsUpdateOwnAssistantConversationService {
  constructor(private readonly repository: ToolsDrizzleAssistantConversationRepository) {}

  async main(
    accountId: string,
    turn: ToolsUpdateAssistantConversationByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(turn, {
      constraint: { where: { accountId: { eq: accountId } } },
      handlerMeta,
    });
  }
}
