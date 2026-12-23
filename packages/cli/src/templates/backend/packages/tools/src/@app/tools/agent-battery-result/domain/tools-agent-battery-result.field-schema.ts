/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryRunFieldSchema } from '@app/tools/agent-battery-run/domain/index.js';
import { ToolsAgentCaseFieldSchema } from '@app/tools/agent-case/domain/index.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAgentBatteryResult, derived from blueprint/tools/agent-battery-result.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAgentBatteryResultFieldSchema: FieldSchema[] = [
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
    name: 'batteryRunId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'batteryRun',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentBatteryRunFieldSchema,
  },
  {
    name: 'agentCaseId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'agentCase',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentCaseFieldSchema,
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
    name: 'repetition',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'output',
    type: 'json',
    nullable: true,
  },
  {
    name: 'hits',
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
