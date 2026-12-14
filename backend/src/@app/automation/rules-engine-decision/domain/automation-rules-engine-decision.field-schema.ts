/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineEntityFieldSchema } from '@app/automation/rules-engine-entity/domain/index.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationRulesEngineDecision, derived from blueprint/automation/rules-engine-decision.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationRulesEngineDecisionFieldSchema: FieldSchema[] = [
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
  },
  {
    name: 'entity',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineEntityFieldSchema,
  },
  {
    name: 'itemId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'account',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'contentHash',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'stoppedAtRuleId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'facts',
    type: 'jsonb',
    nullable: false,
  },
  {
    name: 'rules',
    type: 'jsonb',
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
