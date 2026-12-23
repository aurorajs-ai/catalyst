/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsAgentFieldSchema } from '@app/tools/agent/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAgentMajor, derived from blueprint/tools/agent-major.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAgentMajorFieldSchema: FieldSchema[] = [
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
    name: 'agentId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'agent',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentFieldSchema,
  },
  {
    name: 'number',
    type: 'int',
    nullable: false,
  },
  {
    name: 'inputDefinition',
    type: 'json',
    nullable: false,
  },
  {
    name: 'outputSchema',
    type: 'text',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'comparators',
    type: 'json',
    nullable: false,
  },
  {
    name: 'notStored',
    type: 'json',
    nullable: false,
  },
  {
    name: 'shapeHash',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'state',
    type: 'enum',
    nullable: true,
    enumOptions: ['READY', 'ERROR'],
  },
  {
    name: 'stateMessage',
    type: 'text',
    nullable: true,
  },
  {
    name: 'checkedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'modelRetiresAt',
    type: 'date',
    nullable: true,
  },
  {
    name: 'modelWarning',
    type: 'text',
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
