/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentMajorFieldSchema } from '@app/tools/agent-major/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAgentVersion, derived from blueprint/tools/agent-version.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAgentVersionFieldSchema: FieldSchema[] = [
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
    name: 'majorId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'major',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentMajorFieldSchema,
  },
  {
    name: 'minor',
    type: 'int',
    nullable: false,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['DRAFT', 'ACTIVE', 'RETIRED'],
  },
  {
    name: 'provider',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'model',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'effort',
    type: 'varchar',
    nullable: false,
    maxLength: 16,
    rules: { minLength: 1 },
  },
  {
    name: 'maxTokens',
    type: 'int',
    nullable: false,
  },
  {
    name: 'systemPrompt',
    type: 'text',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'messageTemplate',
    type: 'text',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'descriptions',
    type: 'json',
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
