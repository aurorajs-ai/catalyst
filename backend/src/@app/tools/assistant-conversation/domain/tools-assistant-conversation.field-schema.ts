/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-conversation.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAssistantConversation, derived from cliter/tools/assistant-conversation.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAssistantConversationFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'rowId',
    type: 'bigint',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'conversationId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'lang',
    type: 'varchar',
    nullable: false,
    maxLength: 10,
    rules: { minLength: 1 },
  },
  {
    name: 'question',
    type: 'text',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'answer',
    type: 'text',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'coverage',
    type: 'enum',
    nullable: false,
    enumOptions: ['answered', 'partial', 'not_found'],
  },
  {
    name: 'sentSectionIds',
    type: 'array',
    nullable: false,
  },
  {
    name: 'citedSectionIds',
    type: 'array',
    nullable: false,
  },
  {
    name: 'inputTokens',
    type: 'bigint',
    nullable: false,
  },
  {
    name: 'outputTokens',
    type: 'bigint',
    nullable: false,
  },
  {
    name: 'offeredActionIds',
    type: 'array',
    nullable: false,
  },
  {
    name: 'openedActionId',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'isTourCompleted',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'feedback',
    type: 'enum',
    nullable: true,
    enumOptions: ['useful', 'notUseful'],
  },
  {
    name: 'feedbackReason',
    type: 'enum',
    nullable: true,
    enumOptions: ['missingInfo', 'incorrect', 'unclear'],
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'deletedAt',
    type: 'dateTime',
    nullable: true,
  },
];
