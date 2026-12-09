/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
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
  'business_partner_portal_purchase_invoice__e204e4eb16',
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
    index('business_partner_portal_purchase_invoice_e_204_e_4_e_a42fb37dbd').on(
      table.purchaseInvoiceHeaderId,
    ),
    index('business_partner_portal_purchase_invoice_e_204_e_4_e_288e66068c').on(table.definitionId),
    index('business_partner_portal_purchase_invoice_e_204_e_4_e_b0418fb1df').on(
      table.valueOptionId,
    ),
    index('business_partner_portal_purchase_invoice_e_204_e_4_e_352f7e452f').on(
      table.valueOptionIds,
    ),
    uniqueIndex('business_partner_portal_purchase_invoice_e_204_e_4_e_8047e161e2').on(
      table.purchaseInvoiceHeaderId,
      table.definitionId,
    ),
  ],
);
