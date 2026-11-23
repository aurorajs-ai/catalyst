import { ApiProperty } from '@nestjs/swagger';

export class ToolsAssistantStatusDto {
  @ApiProperty({ type: Boolean, description: 'Whether the assistant switch is on.' })
  isAvailable: boolean;

  @ApiProperty({ type: Boolean, description: 'Whether push-to-talk voice input is enabled.' })
  isPushToTalkEnabled: boolean;

  @ApiProperty({ type: Boolean, description: 'Whether hands-free voice input is enabled.' })
  isHandsFreeEnabled: boolean;
}
