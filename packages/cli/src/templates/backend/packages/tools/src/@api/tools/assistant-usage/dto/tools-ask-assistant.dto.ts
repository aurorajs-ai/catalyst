import { ApiProperty } from '@nestjs/swagger';

export class ToolsAssistantFormOptionDto {
  @ApiProperty({ type: String }) value: string;
  @ApiProperty({ type: String }) label: string;
}

export class ToolsAssistantFormFieldDto {
  @ApiProperty({ type: String }) name: string;
  @ApiProperty({ type: String }) label: string;
  @ApiProperty({ type: String }) kind: string;
  @ApiProperty({ type: [ToolsAssistantFormOptionDto] }) options: ToolsAssistantFormOptionDto[];
  @ApiProperty({
    required: false,
    description: 'Current value; absent for a masked field.',
  })
  value?: unknown;
  @ApiProperty({ type: Boolean }) isMasked: boolean;
  @ApiProperty({ type: Boolean }) isDisabled: boolean;
  @ApiProperty({ type: Boolean }) isRequired: boolean;
  @ApiProperty({ type: Boolean }) isEmpty: boolean;
  @ApiProperty({ type: [String] }) errors: string[];
}

export class ToolsAssistantFormSnapshotDto {
  @ApiProperty({ type: String }) formId: string;
  @ApiProperty({ type: String }) mode: string;
  @ApiProperty({ type: [ToolsAssistantFormFieldDto] }) fields: ToolsAssistantFormFieldDto[];
}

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

  @ApiProperty({
    type: ToolsAssistantFormSnapshotDto,
    required: false,
    description: 'The form the user has open, when the question is asked from one.',
  })
  form?: ToolsAssistantFormSnapshotDto;
}
