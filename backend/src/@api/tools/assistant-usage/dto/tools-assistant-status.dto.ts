import { ApiProperty } from '@nestjs/swagger';

export class ToolsAssistantStatusDto {
  @ApiProperty({ type: Boolean, description: 'Whether the assistant switch is on.' })
  isAvailable: boolean;
}
