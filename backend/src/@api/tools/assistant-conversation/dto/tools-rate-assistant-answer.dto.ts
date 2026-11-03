import {
  ToolsAssistantConversationFeedbackEnum,
  ToolsAssistantConversationFeedbackReasonEnum,
} from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsRateAssistantAnswerDto {
  @ApiProperty({ type: String, description: 'Identifier of the turn to rate.' })
  id: string;

  @ApiProperty({ enum: ToolsAssistantConversationFeedbackEnum, description: 'The rating.' })
  feedback: ToolsAssistantConversationFeedbackEnum;

  @ApiProperty({
    enum: ToolsAssistantConversationFeedbackReasonEnum,
    required: false,
    description: 'Why the answer was not useful. Required when feedback is NOT_USEFUL.',
  })
  feedbackReason?: ToolsAssistantConversationFeedbackReasonEnum;
}
