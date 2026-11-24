/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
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

export const businessPartnerPortalPurchaseInvoicePositionTaxTable = pgTable(
  'business_partner_portal_purchase_invoice_position_tax',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    purchaseInvoicePositionId: uuid('purchase_invoice_position_id').notNull(),
    taxId: uuid('tax_id'),
    label: varchar('label', { length: 128 }),
    percentage: numeric('percentage', { precision: 5, scale: 2 }),
    amount: numeric('amount', { precision: 12, scale: 4 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_pur_inv_pos_tax_row_id').on(table.rowId),
    index('bpp_pur_inv_pos_tax_pos_id').on(table.purchaseInvoicePositionId),
    index('bpp_pur_inv_pos_tax_tax_id').on(table.taxId),
  ],
);
