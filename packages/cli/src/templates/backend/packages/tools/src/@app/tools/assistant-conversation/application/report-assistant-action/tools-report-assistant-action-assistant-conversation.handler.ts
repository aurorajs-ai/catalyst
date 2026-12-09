/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsReportAssistantActionInput } from '@api/graphql.js';
import { ToolsReportAssistantActionDto } from '@api/tools/assistant-conversation/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsUpdateOwnAssistantConversationService } from '../update-own/tools-update-own-assistant-conversation.service.js';

@Injectable()
export class ToolsReportAssistantActionAssistantConversationHandler {
  constructor(private readonly updateOwnService: ToolsUpdateOwnAssistantConversationService) {}

  // No @ApplySchema: the payload is not aggregate-shaped.
  async main(
    payload: ToolsReportAssistantActionInput | ToolsReportAssistantActionDto,
    accountId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const { id, openedActionId, isTourCompleted } = payload;

    // An omitted isTourCompleted stays out of the update, so it never resets a reported tour.
    await this.updateOwnService.main(
      accountId,
      {
        id,
        openedActionId,
        ...(isTourCompleted === undefined || isTourCompleted === null ? {} : { isTourCompleted }),
      },
      handlerMeta,
    );

    return true;
  }
}
