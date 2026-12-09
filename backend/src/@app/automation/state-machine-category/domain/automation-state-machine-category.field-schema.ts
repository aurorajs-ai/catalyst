/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationStateMachineCategory, derived from blueprint/automation/state-machine-category.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationStateMachineCategoryFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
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
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
    createOnly: true,
  },
  {
    name: 'label',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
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
