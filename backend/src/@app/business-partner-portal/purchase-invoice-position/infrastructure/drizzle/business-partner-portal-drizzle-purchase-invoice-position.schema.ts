/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
 */
import {
  bigint,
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

export const businessPartnerPortalPurchaseInvoicePositionTable = pgTable(
  'business_partner_portal_purchase_invoice_position',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    purchaseInvoiceHeaderId: uuid('purchase_invoice_header_id').notNull(),
    positionNumber: smallint('position_number').notNull(),
    description: varchar('description', { length: 510 }).notNull(),
    productCode: varchar('product_code', { length: 64 }),
    quantity: numeric('quantity', { precision: 10, scale: 4 }).notNull().default('1'),
    unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull().default('0'),
    discountPercent: numeric('discount_percent', { precision: 5, scale: 2 }).notNull().default('0'),
    discountAmount: numeric('discount_amount', { precision: 12, scale: 2 }).notNull().default('0'),
    taxPercent: numeric('tax_percent', { precision: 5, scale: 2 }).notNull().default('0'),
    taxAmount: numeric('tax_amount', { precision: 12, scale: 2 }).notNull().default('0'),
    subtotal: numeric('subtotal', { precision: 12, scale: 2 }).notNull().default('0'),
    positionTotal: numeric('position_total', { precision: 12, scale: 2 }).notNull().default('0'),
    expenseCategory: varchar('expense_category', { length: 128 }),
    notes: text('notes'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_pur_inv_pos_row_id').on(table.rowId),
    index('bpp_pur_inv_pos_hdr_id').on(table.purchaseInvoiceHeaderId),
    index('bpp_pur_inv_pos_prod_code').on(table.productCode),
    index('bpp_pur_inv_pos_exp_cat').on(table.expenseCategory),
  ],
);
