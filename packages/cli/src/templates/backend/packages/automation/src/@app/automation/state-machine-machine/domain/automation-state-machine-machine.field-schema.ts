/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationStateMachineMachine, derived from blueprint/automation/state-machine-machine.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationStateMachineMachineFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'entityType',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
    createOnly: true,
  },
  {
    name: 'field',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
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
