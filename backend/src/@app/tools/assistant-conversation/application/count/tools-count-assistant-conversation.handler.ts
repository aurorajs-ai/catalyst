/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-conversation.aurora.yaml
 */
import { ToolsCountAssistantConversationService } from '@app/tools/assistant-conversation/application/count/tools-count-assistant-conversation.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCountAssistantConversationHandler {
  constructor(private readonly countService: ToolsCountAssistantConversationService) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.countService.main(queryStatement, constraint, handlerMeta);
  }
}
