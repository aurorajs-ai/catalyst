/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import {
  bigint,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsAgentTable = pgTable(
  'tools_agent',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    boundedContext: varchar('bounded_context', { length: 64 }).notNull(),
    threshold: integer('threshold').notNull().default(0),
    monthlyTokenLimit: integer('monthly_token_limit'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_agent_row_id').on(table.rowId),
    uniqueIndex('tools_agent_bounded_context_code').on(table.boundedContext, table.code),
  ],
);
