/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAssistantConversationsService } from '@app/tools/assistant-conversation/application/paginate/tools-paginate-assistant-conversations.service.js';
import { ToolsAssistantConversationFieldSchema } from '@app/tools/assistant-conversation/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAssistantConversationsHandler {
  constructor(private readonly paginateService: ToolsPaginateAssistantConversationsService) {}

  @Format(ToolsAssistantConversationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
