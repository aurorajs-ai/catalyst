/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinitionColumnFieldSchema } from '@app/automation/rules-engine-definition-column/domain/index.js';
import { AutomationRulesEngineDefinitionRowFieldSchema } from '@app/automation/rules-engine-definition-row/domain/index.js';
import { AutomationRulesEngineEntityFieldSchema } from '@app/automation/rules-engine-entity/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationRulesEngineDefinition, derived from blueprint/automation/rules-engine-definition.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationRulesEngineDefinitionFieldSchema: FieldSchema[] = [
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
    name: 'entityId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    createOnly: true,
  },
  {
    name: 'entity',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineEntityFieldSchema,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'description',
    type: 'text',
    nullable: true,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'columns',
    type: 'relation',
    cardinality: 'many',
    target: () => AutomationRulesEngineDefinitionColumnFieldSchema,
  },
  {
    name: 'rows',
    type: 'relation',
    cardinality: 'many',
    target: () => AutomationRulesEngineDefinitionRowFieldSchema,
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
