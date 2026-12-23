/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentRunFieldSchema } from '@app/tools/agent-run/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAgentCorrection, derived from blueprint/tools/agent-correction.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAgentCorrectionFieldSchema: FieldSchema[] = [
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
    name: 'runId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'run',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentRunFieldSchema,
  },
  {
    name: 'fieldPath',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'answeredValue',
    type: 'json',
    nullable: true,
  },
  {
    name: 'finalValue',
    type: 'json',
    nullable: true,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['PENDING', 'AGENT_ERROR', 'DISCARDED'],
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
