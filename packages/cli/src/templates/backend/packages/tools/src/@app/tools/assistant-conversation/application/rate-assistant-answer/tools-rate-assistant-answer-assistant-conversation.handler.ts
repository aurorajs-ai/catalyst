/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import {
  ToolsAssistantConversationFeedbackEnum,
  ToolsAssistantConversationFeedbackReasonEnum,
  ToolsRateAssistantAnswerInput,
} from '@api/graphql.js';
import { ToolsRateAssistantAnswerDto } from '@api/tools/assistant-conversation/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ToolsUpdateOwnAssistantConversationService } from '../update-own/tools-update-own-assistant-conversation.service.js';

@Injectable()
export class ToolsRateAssistantAnswerAssistantConversationHandler {
  constructor(private readonly updateOwnService: ToolsUpdateOwnAssistantConversationService) {}

  // No @ApplySchema: the payload is not aggregate-shaped, and the enum values are checked here.
  async main(
    payload: ToolsRateAssistantAnswerInput | ToolsRateAssistantAnswerDto,
    accountId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const { id, feedback, feedbackReason } = payload;

    if (!Object.values(ToolsAssistantConversationFeedbackEnum).includes(feedback)) {
      throw new BadRequestException('feedback must be USEFUL or NOT_USEFUL');
    }

    if (feedback === ToolsAssistantConversationFeedbackEnum.NOT_USEFUL && !feedbackReason) {
      throw new BadRequestException('feedbackReason is required when feedback is NOT_USEFUL');
    }

    if (
      feedback === ToolsAssistantConversationFeedbackEnum.NOT_USEFUL &&
      !Object.values(ToolsAssistantConversationFeedbackReasonEnum).includes(feedbackReason!)
    ) {
      throw new BadRequestException('feedbackReason must be MISSING_INFO, INCORRECT or UNCLEAR');
    }

    // A useful rating drops the reason of a previous not useful one.
    await this.updateOwnService.main(
      accountId,
      {
        id,
        feedback,
        feedbackReason:
          feedback === ToolsAssistantConversationFeedbackEnum.USEFUL ? null : feedbackReason,
      },
      handlerMeta,
    );

    return true;
  }
}
