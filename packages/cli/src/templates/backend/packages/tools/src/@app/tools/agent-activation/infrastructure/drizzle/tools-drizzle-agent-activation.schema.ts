/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { toolsAgentBatteryRunTable } from '@app/tools/agent-battery-run/infrastructure/drizzle/tools-drizzle-agent-battery-run.schema.js';
import { toolsAgentVersionTable } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.schema.js';
import {
  bigint,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsAgentActivationTable = pgTable(
  'tools_agent_activation',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    versionId: uuid('version_id')
      .notNull()
      .references(() => toolsAgentVersionTable.id, { onDelete: 'restrict' }),
    previousVersionId: uuid('previous_version_id').references(() => toolsAgentVersionTable.id, {
      onDelete: 'restrict',
    }),
    accountId: uuid('account_id'),
    accountUsername: varchar('account_username', { length: 128 }),
    batteryRunId: uuid('battery_run_id').references(() => toolsAgentBatteryRunTable.id, {
      onDelete: 'restrict',
    }),
    reason: text('reason'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_agent_activation_row_id').on(table.rowId),
    index('tools_agent_activation_version_id').on(table.versionId),
  ],
);
