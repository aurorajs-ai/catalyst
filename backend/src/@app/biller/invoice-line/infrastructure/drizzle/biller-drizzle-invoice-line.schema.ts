/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import {
  bigint,
  index,
  integer,
  numeric,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const billerInvoiceLineTable = pgTable(
  'biller_invoice_line',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    invoiceId: uuid('invoice_id').notNull(),
    concept: varchar('concept', { length: 255 }).notNull(),
    deviceId: uuid('device_id'),
    deviceCount: integer('device_count').notNull().default(1),
    quantity: numeric('quantity', { precision: 12, scale: 2 }).notNull().default('1'),
    netAmount: numeric('net_amount', { precision: 12, scale: 2 }).notNull(),
    taxRate: numeric('tax_rate', { precision: 5, scale: 4 }).notNull(),
    grossAmount: numeric('gross_amount', { precision: 12, scale: 2 }).notNull(),
    sourceRef: varchar('source_ref', { length: 128 }),
    sort: smallint('sort'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_invoice_line_row_id').on(table.rowId),
    index('biller_invoice_line_invoice_id').on(table.invoiceId),
    index('biller_invoice_line_device_id').on(table.deviceId),
  ],
);
