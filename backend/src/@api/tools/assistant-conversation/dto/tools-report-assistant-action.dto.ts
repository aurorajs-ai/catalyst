import { ApiProperty } from '@nestjs/swagger';

export class ToolsReportAssistantActionDto {
  @ApiProperty({ type: String, description: 'Identifier of the turn that offered the action.' })
  id: string;

  @ApiProperty({ type: String, description: 'Id of the offered action the user opened.' })
  openedActionId: string;

  @ApiProperty({
    type: Boolean,
    required: false,
    description: 'Whether the user completed the tour of the action. Omit to leave it unchanged.',
  })
  isTourCompleted?: boolean;
}
