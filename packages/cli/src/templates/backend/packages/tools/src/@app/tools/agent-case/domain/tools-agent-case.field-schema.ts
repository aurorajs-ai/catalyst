/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentMajorFieldSchema } from '@app/tools/agent-major/domain/index.js';
import { ToolsAgentRunFieldSchema } from '@app/tools/agent-run/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAgentCase, derived from blueprint/tools/agent-case.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAgentCaseFieldSchema: FieldSchema[] = [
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
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'input',
    type: 'json',
    nullable: true,
  },
  {
    name: 'startingData',
    type: 'json',
    nullable: true,
  },
  {
    name: 'expectedValues',
    type: 'json',
    nullable: false,
  },
  {
    name: 'runId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'run',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentRunFieldSchema,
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
