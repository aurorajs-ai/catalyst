/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAgentRun, derived from blueprint/tools/agent-run.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAgentRunFieldSchema: FieldSchema[] = [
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
    name: 'versionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'version',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentVersionFieldSchema,
  },
  {
    name: 'model',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['PENDING', 'COMPLETED', 'FAILED'],
  },
  {
    name: 'isPinned',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isDeferred',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'input',
    type: 'json',
    nullable: true,
  },
  {
    name: 'output',
    type: 'json',
    nullable: true,
  },
  {
    name: 'finalValues',
    type: 'json',
    nullable: true,
  },
  {
    name: 'inputTokens',
    type: 'int',
    nullable: false,
  },
  {
    name: 'outputTokens',
    type: 'int',
    nullable: false,
  },
  {
    name: 'durationMs',
    type: 'int',
    nullable: true,
  },
  {
    name: 'error',
    type: 'text',
    nullable: true,
  },
  {
    name: 'deferredReference',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'erasedAt',
    type: 'dateTime',
    nullable: true,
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
