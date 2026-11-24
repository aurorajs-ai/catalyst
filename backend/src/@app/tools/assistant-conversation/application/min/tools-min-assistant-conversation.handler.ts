/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsMinAssistantConversationService } from '@app/tools/assistant-conversation/application/min/tools-min-assistant-conversation.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsMinAssistantConversationHandler {
  constructor(private readonly minService: ToolsMinAssistantConversationService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.minService.main(column, queryStatement, constraint, handlerMeta);
  }
}
