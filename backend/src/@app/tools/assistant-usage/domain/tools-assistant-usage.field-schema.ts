/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAssistantUsage, derived from blueprint/tools/assistant-usage.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAssistantUsageFieldSchema: FieldSchema[] = [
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
    name: 'period',
    type: 'varchar',
    nullable: false,
    maxLength: 7,
    rules: { minLength: 1 },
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
