import { ApiProperty } from '@nestjs/swagger';

export class ToolsAskAssistantDto {
  @ApiProperty({ type: String, description: 'Language code of the manual the question is about.' })
  lang: string;

  @ApiProperty({
    type: String,
    description: 'Identifier the chat creates per conversation, only to group its turns.',
  })
  conversationId: string;

  @ApiProperty({ type: String, description: 'The question of the user.' })
  question: string;

  @ApiProperty({
    type: [String],
    description:
      'Ids of the manual sections that may answer the question (the first ones are used).',
  })
  sectionIds: string[];
}
