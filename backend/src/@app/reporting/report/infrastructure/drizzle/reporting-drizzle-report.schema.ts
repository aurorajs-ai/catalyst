/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import {
  bigint,
  boolean,
  index,
  integer,
  json,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const reportingReportTable = pgTable(
  'reporting_report',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull(),
    definitionKey: varchar('definition_key', { length: 128 }).notNull(),
    name: varchar('name', { length: 256 }).notNull(),
    description: text('description'),
    categoryId: uuid('category_id').notNull(),
    owner: varchar('owner', { length: 128 }),
    updateFrequency: varchar('update_frequency', { length: 64 }),
    selection: json('selection').notNull(),
    isSystem: boolean('is_system').notNull().default(false),
    accountId: uuid('account_id'),
    visibility: varchar('visibility', { length: 16 }).notNull().default('public'),
    tenantId: uuid('tenant_id'),
    lastRunAt: timestamp('last_run_at', { mode: 'string', withTimezone: true }),
    lastRowCount: integer('last_row_count'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('row_id_key').on(table.rowId),
    index('definition_key_idx').on(table.definitionKey),
    index('category_id_idx').on(table.categoryId),
    index('account_id_idx').on(table.accountId),
    index('tenant_id_idx').on(table.tenantId),
  ],
);
