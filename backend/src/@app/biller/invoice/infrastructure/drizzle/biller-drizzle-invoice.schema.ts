/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import {
  bigint,
  boolean,
  char,
  index,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const billerInvoiceTable = pgTable(
  'biller_invoice',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    billingRunId: uuid('billing_run_id').notNull(),
    customerId: uuid('customer_id').notNull(),
    period: char('period', { length: 6 }).notNull(),
    periodStart: timestamp('period_start', { mode: 'string', withTimezone: true }).notNull(),
    periodEnd: timestamp('period_end', { mode: 'string', withTimezone: true }).notNull(),
    issuedAt: timestamp('issued_at', { mode: 'string', withTimezone: true }).notNull(),
    dueDate: timestamp('due_date', { mode: 'string', withTimezone: true }).notNull(),
    number: varchar('number', { length: 64 }).notNull(),
    idempotencyKey: varchar('idempotency_key', { length: 128 }).notNull(),
    netTotal: numeric('net_total', { precision: 12, scale: 2 }).notNull(),
    taxTotal: numeric('tax_total', { precision: 12, scale: 2 }).notNull(),
    grossTotal: numeric('gross_total', { precision: 12, scale: 2 }).notNull(),
    toRefund: boolean('to_refund').notNull().default(false),
    remittanceId: uuid('remittance_id'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_invoice_row_id').on(table.rowId),
    index('biller_invoice_billing_run_id').on(table.billingRunId),
    index('biller_invoice_customer_id').on(table.customerId),
    index('biller_invoice_period').on(table.period),
    uniqueIndex('biller_invoice_number').on(table.number),
    uniqueIndex('biller_invoice_idempotency_key').on(table.idempotencyKey),
    index('biller_invoice_remittance_id').on(table.remittanceId),
  ],
);
