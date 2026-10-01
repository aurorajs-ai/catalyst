/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationRulesEngineDestinationCodeMailbox, derived from cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationRulesEngineDestinationCodeMailboxFieldSchema: FieldSchema[] = [
  {
    name: 'rulesEngineDestinationCodeId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'rulesEngineDestinationCode',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineDestinationCodeFieldSchema,
  },
  {
    name: 'mailboxId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'mailbox',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationRulesEngineMailboxFieldSchema,
  },
];
