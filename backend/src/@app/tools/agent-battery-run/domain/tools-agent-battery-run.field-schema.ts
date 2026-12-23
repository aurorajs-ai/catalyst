/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentMajorFieldSchema } from '@app/tools/agent-major/domain/index.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAgentBatteryRun, derived from blueprint/tools/agent-battery-run.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAgentBatteryRunFieldSchema: FieldSchema[] = [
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
    name: 'candidateVersionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'candidateVersion',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentVersionFieldSchema,
  },
  {
    name: 'activeVersionId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'activeVersion',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentVersionFieldSchema,
  },
  {
    name: 'repetitions',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'threshold',
    type: 'int',
    nullable: false,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED'],
  },
  {
    name: 'hasPassed',
    type: 'boolean',
    nullable: true,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'accountUsername',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'finishedAt',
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
