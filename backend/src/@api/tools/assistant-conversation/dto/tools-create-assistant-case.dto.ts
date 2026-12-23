import { ToolsAssistantConversationCoverageEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsCreateAssistantCaseDto {
  @ApiProperty({ type: String, description: 'Identifier of the turn the case comes from.' })
  turnId: string;

  @ApiProperty({ type: String, description: 'Name of the test case.' })
  name: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'The question the case asks. The one of the turn when absent.',
  })
  question?: string;

  @ApiProperty({ type: String, description: 'Path of the screen the question is asked from.' })
  route: string;

  @ApiProperty({
    enum: ToolsAssistantConversationCoverageEnum,
    description: 'The coverage the answer must declare.',
  })
  coverage: ToolsAssistantConversationCoverageEnum;

  @ApiProperty({ type: [String], description: 'The manual sections the answer must cite.' })
  citedSectionIds: string[];
}
