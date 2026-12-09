/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import {
  ToolsAssistantConversation,
  ToolsCreateAssistantConversationInput,
  ToolsUpdateAssistantConversationByIdInput,
  ToolsUpdateAssistantConversationsInput,
} from '@api/graphql.js';
import { toolsAssistantConversationTable } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAssistantConversationRepository extends DrizzleCatalystRepository<
  typeof toolsAssistantConversationTable.$inferSelect,
  ToolsAssistantConversation,
  ToolsCreateAssistantConversationInput,
  ToolsUpdateAssistantConversationByIdInput,
  ToolsUpdateAssistantConversationsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsAssistantConversationTable;
    this.queryKey = 'toolsAssistantConversation';
    this.aggregateName = 'ToolsAssistantConversation';
  }
}
