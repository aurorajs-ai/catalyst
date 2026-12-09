/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineActionTypeFieldSchema } from '@app/automation/rules-engine-action-type/domain/index.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { AutomationRulesEngineFieldFieldSchema } from '@app/automation/rules-engine-field/domain/index.js';
import { AutomationRulesEngineOperatorFieldSchema } from '@app/automation/rules-engine-operator/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationRulesEngineDefinitionColumn, derived from blueprint/automation/rules-engine-definition-column.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationRulesEngineDefinitionColumnFieldSchema: FieldSchema[] = [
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
    name: 'definitionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    createOnly: true,
  },
  {
    name: 'definition',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineDefinitionFieldSchema,
  },
  {
    name: 'kind',
    type: 'enum',
    nullable: false,
    enumOptions: ['CONDITION', 'ACTION'],
    createOnly: true,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'fieldId',
    type: 'id',
    nullable: true,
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
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'operator',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineOperatorFieldSchema,
  },
  {
    name: 'actionTypeId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'actionType',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineActionTypeFieldSchema,
  },
  {
    name: 'allowedValues',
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
