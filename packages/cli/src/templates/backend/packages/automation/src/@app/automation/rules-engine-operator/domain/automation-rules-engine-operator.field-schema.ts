/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationRulesEngineOperator, derived from blueprint/automation/rules-engine-operator.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationRulesEngineOperatorFieldSchema: FieldSchema[] = [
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
    name: 'valueKind',
    type: 'enum',
    nullable: false,
    enumOptions: ['NONE', 'SINGLE', 'LIST'],
    readOnly: true,
  },
  {
    name: 'valueTypes',
    type: 'array',
    nullable: false,
    readOnly: true,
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
