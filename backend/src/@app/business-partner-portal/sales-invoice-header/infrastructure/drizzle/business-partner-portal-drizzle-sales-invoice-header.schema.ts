/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import {
  bigint,
  char,
  index,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalSalesInvoiceHeaderTable = pgTable(
  'business_partner_portal_sales_invoice_header',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    invoiceNumber: varchar('invoice_number', { length: 64 }).notNull(),
    externalId: varchar('external_id', { length: 64 }),
    externalSystemCode: varchar('external_system_code', { length: 16 }),
    businessPartnerId: uuid('business_partner_id').notNull(),
    invoiceDate: timestamp('invoice_date', { mode: 'string', withTimezone: true }).notNull(),
    dueDate: timestamp('due_date', { mode: 'string', withTimezone: true }),
    status: varchar('status').notNull().default('DRAFT'),
    subtotal: numeric('subtotal', { precision: 12, scale: 2 }).notNull().default('0'),
    taxAmount: numeric('tax_amount', { precision: 12, scale: 2 }).notNull().default('0'),
    discountAmount: numeric('discount_amount', { precision: 12, scale: 2 }).notNull().default('0'),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull().default('0'),
    paidAmount: numeric('paid_amount', { precision: 12, scale: 2 }).notNull().default('0'),
    currencyCode: char('currency_code', { length: 3 }).notNull().default('USD'),
    paymentTermDays: smallint('payment_term_days'),
    notes: text('notes'),
    customerNotes: text('customer_notes'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_sal_inv_hdr_row_id').on(table.rowId),
    uniqueIndex('bpp_sales_inv_hdr_inv_number').on(table.invoiceNumber),
    index('bpp_sal_inv_hdr_external_id').on(table.externalId),
    index('bpp_sales_inv_hdr_bp_id').on(table.businessPartnerId),
    index('bpp_sales_inv_hdr_inv_date').on(table.invoiceDate),
    index('bpp_sal_inv_hdr_due_date').on(table.dueDate),
    index('bpp_sal_inv_hdr_status').on(table.status),
    index('bpp_sales_inv_hdr_total_amount').on(table.totalAmount),
  ],
);
