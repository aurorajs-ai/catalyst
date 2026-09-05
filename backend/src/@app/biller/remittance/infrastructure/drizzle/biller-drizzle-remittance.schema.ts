/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import {
  bigint,
  boolean,
  char,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const billerRemittanceTable = pgTable(
  'biller_remittance',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    billingRunId: uuid('billing_run_id').notNull(),
    period: char('period', { length: 6 }).notNull(),
    status: varchar('status').notNull().default('GENERATED'),
    isPartial: boolean('is_partial').notNull().default(false),
    invoiceCount: integer('invoice_count').notNull().default(0),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull().default('0'),
    generatedAt: timestamp('generated_at', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_remittance_row_id').on(table.rowId),
    index('biller_remittance_billing_run_id').on(table.billingRunId),
  ],
);
