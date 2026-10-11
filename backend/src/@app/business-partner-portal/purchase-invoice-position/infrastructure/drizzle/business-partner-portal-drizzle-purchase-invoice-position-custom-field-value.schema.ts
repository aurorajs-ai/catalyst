/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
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
import { businessPartnerPortalPurchaseInvoicePositionTable } from './business-partner-portal-drizzle-purchase-invoice-position.schema.js';

/**
 * Custom-field value satellite table for BusinessPartnerPortalPurchaseInvoicePosition (hasCustomFields: true).
 * One row per (parent, custom-field definition) pair — see design.md D2 of the
 * add-custom-fields change. `definitionId` is a soft reference (no FK
 * constraint): the target definition row is owned by a different, dynamic
 * (tenant-authored) aggregate.
 */
export const businessPartnerPortalPurchaseInvoicePositionCustomFieldValueTable = pgTable(
  'business_partner_portal_purchase_invoice_position_custom_field_value',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(),
    purchaseInvoicePositionId: uuid('purchase_invoice_position_id')
      .notNull()
      .references(() => businessPartnerPortalPurchaseInvoicePositionTable.id, {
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
    index('business_partner_portal_purchase_invoice_position_cu_4683c3e0a5').on(
      table.purchaseInvoicePositionId,
    ),
    index('business_partner_portal_purchase_invoice_position_cu_0c3b922967').on(table.definitionId),
    index('business_partner_portal_purchase_invoice_position_cu_8c67fabf30').on(
      table.valueOptionId,
    ),
    index('business_partner_portal_purchase_invoice_position_cu_d19399e009').on(
      table.valueOptionIds,
    ),
    uniqueIndex('business_partner_portal_purchase_invoice_position_cu_7fb2ca45b1').on(
      table.purchaseInvoicePositionId,
      table.definitionId,
    ),
  ],
);
