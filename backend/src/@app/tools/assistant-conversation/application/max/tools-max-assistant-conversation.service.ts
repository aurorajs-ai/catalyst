/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsDrizzleAssistantConversationRepository } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsMaxAssistantConversationService {
  constructor(private readonly repository: ToolsDrizzleAssistantConversationRepository) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.repository.max(column, {
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
