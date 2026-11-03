import { ToolsAssistantConversationCoverageEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAssistantCitationDto {
  @ApiProperty({ type: String }) sectionId: string;
  @ApiProperty({ type: String }) chapterId: string;
  @ApiProperty({ type: String }) title: string;
}

export class ToolsAssistantActionDto {
  @ApiProperty({ type: String }) actionId: string;
  @ApiProperty({ type: String }) label: string;
  @ApiProperty({ type: String }) route: string;
  @ApiProperty({ enum: ['open', 'create'] }) kind: 'open' | 'create';
  @ApiProperty({ type: String, nullable: true }) tourId: string | null;
}

export class ToolsAssistantAnswerDto {
  @ApiProperty({ type: String, description: 'Identifier of the stored turn, used to rate it.' })
  turnId: string;

  @ApiProperty({ type: String }) answer: string;

  @ApiProperty({ enum: ToolsAssistantConversationCoverageEnum })
  coverage: ToolsAssistantConversationCoverageEnum;

  @ApiProperty({ type: [ToolsAssistantCitationDto] }) citations: ToolsAssistantCitationDto[];

  @ApiProperty({ type: [ToolsAssistantActionDto] }) actions: ToolsAssistantActionDto[];
}
