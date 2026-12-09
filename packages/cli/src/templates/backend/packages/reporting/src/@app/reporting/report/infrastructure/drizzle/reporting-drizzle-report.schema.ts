/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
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
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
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
    uniqueIndex('reporting_report_row_id').on(table.rowId),
    index('reporting_report_definition_key').on(table.definitionKey),
    index('reporting_report_category_id').on(table.categoryId),
    index('reporting_report_account_id').on(table.accountId),
    index('reporting_report_tenant_id').on(table.tenantId),
  ],
);
