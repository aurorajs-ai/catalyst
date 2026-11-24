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

export class ToolsAssistantScreenStatusDto {
  @ApiProperty({ type: String }) label: string;
}

export class ToolsAssistantScreenActionDto {
  @ApiProperty({ type: String }) label: string;
  @ApiProperty({ type: Boolean }) available: boolean;
  @ApiProperty({ type: [String] }) missingConditions: string[];
}

export class ToolsAssistantScreenFactDto {
  @ApiProperty({ type: String }) label: string;
  @ApiProperty({ type: String }) value: string;
}

export class ToolsAssistantScreenRowDto {
  @ApiProperty({ type: String }) label: string;
  @ApiProperty({ type: [String] }) warnings: string[];
}

export class ToolsAssistantScreenTableDto {
  @ApiProperty({ type: String }) label: string;
  @ApiProperty({ type: Number }) count: number;
  @ApiProperty({ type: [ToolsAssistantScreenRowDto] }) rows: ToolsAssistantScreenRowDto[];
}

export class ToolsAssistantScreenDto {
  @ApiProperty({ type: String, description: '`<bc>.<module>` of the screen.' })
  screenId: string;
  @ApiProperty({ type: ToolsAssistantScreenStatusDto, required: false })
  status?: ToolsAssistantScreenStatusDto;
  @ApiProperty({ type: [String], required: false }) issues?: string[];
  @ApiProperty({ type: [ToolsAssistantScreenActionDto], required: false })
  actions?: ToolsAssistantScreenActionDto[];
  @ApiProperty({ type: [ToolsAssistantScreenFactDto], required: false })
  facts?: ToolsAssistantScreenFactDto[];
  @ApiProperty({ type: [ToolsAssistantScreenTableDto], required: false })
  rows?: ToolsAssistantScreenTableDto[];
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

  @ApiProperty({
    type: ToolsAssistantScreenDto,
    required: false,
    description: 'What the screen the user has open shows, when it publishes its context.',
  })
  screen?: ToolsAssistantScreenDto;

  @ApiProperty({
    type: String,
    required: false,
    maxLength: 200,
    description: 'Path of the screen the user has open, without query string or fragment.',
  })
  route?: string;
}
