/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { AutomationRulesEngineFieldFieldSchema } from '@app/automation/rules-engine-field/domain/index.js';
import { AutomationRulesEngineOperatorFieldSchema } from '@app/automation/rules-engine-operator/domain/index.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationRulesEngineCondition, derived from blueprint/automation/rules-engine-condition.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationRulesEngineConditionFieldSchema: FieldSchema[] = [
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
    name: 'ruleId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    createOnly: true,
  },
  {
    name: 'rule',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineRuleFieldSchema,
  },
  {
    name: 'fieldId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'field',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineFieldFieldSchema,
  },
  {
    name: 'operatorId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'operator',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineOperatorFieldSchema,
  },
  {
    name: 'value',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'values',
    type: 'array',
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
