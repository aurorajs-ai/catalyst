/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { toolsAgentMajorTable } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.schema.js';
import { toolsAgentVersionTable } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.schema.js';
import {
  bigint,
  boolean,
  integer,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsAgentBatteryRunTable = pgTable(
  'tools_agent_battery_run',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    majorId: uuid('major_id')
      .notNull()
      .references(() => toolsAgentMajorTable.id, { onDelete: 'restrict' }),
    candidateVersionId: uuid('candidate_version_id')
      .notNull()
      .references(() => toolsAgentVersionTable.id, { onDelete: 'cascade' }),
    activeVersionId: uuid('active_version_id').references(() => toolsAgentVersionTable.id, {
      onDelete: 'cascade',
    }),
    repetitions: smallint('repetitions').notNull().default(1),
    threshold: integer('threshold').notNull(),
    status: varchar('status').notNull().default('PENDING'),
    hasPassed: boolean('has_passed'),
    accountId: uuid('account_id'),
    accountUsername: varchar('account_username', { length: 128 }),
    finishedAt: timestamp('finished_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [uniqueIndex('tools_agent_battery_run_row_id').on(table.rowId)],
);
