/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import {
  bigint,
  index,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalPurchaseInvoiceTaxBreakdownTable = pgTable(
  'business_partner_portal_purchase_invoice_tax_breakdown',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    purchaseInvoiceHeaderId: uuid('purchase_invoice_header_id').notNull(),
    taxId: uuid('tax_id'),
    label: varchar('label', { length: 128 }),
    percentage: numeric('percentage', { precision: 5, scale: 2 }),
    base: numeric('base', { precision: 12, scale: 2 }),
    amount: numeric('amount', { precision: 12, scale: 2 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_pur_inv_tax_brk_row_id').on(table.rowId),
    index('bpp_pur_inv_tax_brk_hdr_id').on(table.purchaseInvoiceHeaderId),
    index('bpp_pur_inv_tax_brk_tax_id').on(table.taxId),
  ],
);
