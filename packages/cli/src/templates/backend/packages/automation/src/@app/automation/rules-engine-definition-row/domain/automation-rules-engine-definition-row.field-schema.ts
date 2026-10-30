/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-definition-row.aurora.yaml
 */
import { AutomationRulesEngineDefinitionCellFieldSchema } from '@app/automation/rules-engine-definition-cell/domain/index.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationRulesEngineDefinitionRow, derived from cliter/automation/rules-engine-definition-row.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationRulesEngineDefinitionRowFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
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
    name: 'sort',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isStopsEvaluation',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'cells',
    type: 'relation',
    cardinality: 'many',
    target: () => AutomationRulesEngineDefinitionCellFieldSchema,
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
