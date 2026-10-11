/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */

import {
  bigint,
  boolean,
  date,
  index,
  numeric,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { businessPartnerPortalPurchaseInvoiceHeaderTable } from './business-partner-portal-drizzle-purchase-invoice-header.schema.js';

/**
 * Custom-field value satellite table for BusinessPartnerPortalPurchaseInvoiceHeader (hasCustomFields: true).
 * One row per (parent, custom-field definition) pair — see design.md D2 of the
 * add-custom-fields change. `definitionId` is a soft reference (no FK
 * constraint): the target definition row is owned by a different, dynamic
 * (tenant-authored) aggregate.
 */
export const businessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueTable = pgTable(
  'business_partner_portal_purchase_invoice_header_custom_field_value',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(),
    purchaseInvoiceHeaderId: uuid('purchase_invoice_header_id')
      .notNull()
      .references(() => businessPartnerPortalPurchaseInvoiceHeaderTable.id, {
        onDelete: 'cascade',
      }),
    definitionId: uuid('definition_id').notNull(),
    valueText: text('value_text'),
    valueNumber: numeric('value_number'),
    valueDate: date('value_date', { mode: 'string' }),
    valueBoolean: boolean('value_boolean'),
    valueOptionId: uuid('value_option_id'),
    valueOptionIds: uuid('value_option_ids').array(),
    valueEncrypted: text('value_encrypted'),
    createdAt: bigint('created_at', { mode: 'number' }),
    updatedAt: bigint('updated_at', { mode: 'number' }),
  },
  (table) => [
    index('business_partner_portal_purchase_invoice_header_cust_f9ce33a3d6').on(
      table.purchaseInvoiceHeaderId,
    ),
    index('business_partner_portal_purchase_invoice_header_cust_94d27ac7ea').on(table.definitionId),
    index('business_partner_portal_purchase_invoice_header_cust_db4a10962e').on(
      table.valueOptionId,
    ),
    index('business_partner_portal_purchase_invoice_header_cust_1d45dc3b82').on(
      table.valueOptionIds,
    ),
    uniqueIndex('business_partner_portal_purchase_invoice_header_cust_9877646f9b').on(
      table.purchaseInvoiceHeaderId,
      table.definitionId,
    ),
  ],
);
