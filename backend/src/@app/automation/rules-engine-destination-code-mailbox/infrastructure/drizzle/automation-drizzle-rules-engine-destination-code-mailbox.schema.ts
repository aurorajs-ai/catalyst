/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const automationRulesEngineDestinationCodeMailboxTable = pgTable(
  'automation_rules_engine_destination_code_mailbox',
  {
    rulesEngineDestinationCodeId: uuid('rules_engine_destination_code_id').notNull(),
    mailboxId: uuid('mailbox_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.rulesEngineDestinationCodeId, table.mailboxId] })],
);
