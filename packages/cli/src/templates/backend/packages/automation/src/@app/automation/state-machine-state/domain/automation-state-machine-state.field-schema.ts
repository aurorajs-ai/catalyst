/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineCategoryFieldSchema } from '@app/automation/state-machine-category/domain/index.js';
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationStateMachineState, derived from blueprint/automation/state-machine-state.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationStateMachineStateFieldSchema: FieldSchema[] = [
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
    name: 'machineId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    createOnly: true,
  },
  {
    name: 'machine',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationStateMachineMachineFieldSchema,
  },
  {
    name: 'categoryId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'category',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationStateMachineCategoryFieldSchema,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
    createOnly: true,
  },
  {
    name: 'nameI18n',
    type: 'jsonb',
    nullable: false,
  },
  {
    name: 'color',
    type: 'varchar',
    nullable: true,
    maxLength: 8,
  },
  {
    name: 'isInitial',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isMinimum',
    type: 'boolean',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'sort',
    type: 'smallint',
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
