/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAssistantConversation, derived from blueprint/tools/assistant-conversation.module.yaml.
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
    name: 'accountUsername',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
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
    enumOptions: ['ANSWERED', 'PARTIAL', 'NOT_FOUND'],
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
    name: 'model',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'agentVersion',
    type: 'varchar',
    nullable: true,
    maxLength: 16,
  },
  {
    name: 'modelHosting',
    type: 'enum',
    nullable: true,
    enumOptions: ['HOSTED', 'SELF_HOSTED'],
  },
  {
    name: 'estimatedCost',
    type: 'decimal',
    nullable: true,
    decimals: [15, 8],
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
    enumOptions: ['USEFUL', 'NOT_USEFUL'],
  },
  {
    name: 'feedbackReason',
    type: 'enum',
    nullable: true,
    enumOptions: ['MISSING_INFO', 'INCORRECT', 'UNCLEAR'],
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
