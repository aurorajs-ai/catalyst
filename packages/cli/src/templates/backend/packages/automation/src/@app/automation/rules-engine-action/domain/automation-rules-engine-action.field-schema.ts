/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationRulesEngineActionTypeFieldSchema } from '@app/automation/rules-engine-action-type/domain/index.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationRulesEngineAction, derived from blueprint/automation/rules-engine-action.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationRulesEngineActionFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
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
    name: 'actionTypeId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'actionType',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineActionTypeFieldSchema,
  },
  {
    name: 'parameters',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: false,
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
