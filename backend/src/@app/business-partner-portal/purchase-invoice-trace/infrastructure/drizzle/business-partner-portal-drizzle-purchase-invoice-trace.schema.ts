/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import {
  bigint,
  index,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalPurchaseInvoiceTraceTable = pgTable(
  'business_partner_portal_purchase_invoice_trace',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    purchaseInvoiceHeaderId: uuid('purchase_invoice_header_id').notNull(),
    eventType: varchar('event_type').notNull(),
    accountId: uuid('account_id'),
    detail: jsonb('detail').notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_pur_inv_trace_row_id').on(table.rowId),
    index('bpp_pur_inv_trace_hdr_id').on(table.purchaseInvoiceHeaderId),
  ],
);
