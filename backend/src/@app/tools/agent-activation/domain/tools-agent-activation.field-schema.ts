/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentBatteryRunFieldSchema } from '@app/tools/agent-battery-run/domain/index.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsAgentActivation, derived from blueprint/tools/agent-activation.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsAgentActivationFieldSchema: FieldSchema[] = [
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
    name: 'previousVersionId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'previousVersion',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentVersionFieldSchema,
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
    name: 'batteryRunId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'batteryRun',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsAgentBatteryRunFieldSchema,
  },
  {
    name: 'reason',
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
