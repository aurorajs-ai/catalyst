/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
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
  'business_partner_portal_purchase_invoice__0a13dcbcf2',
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
    index('business_partner_portal_purchase_invoice_0_a_13_dcbc_f2007479d4').on(
      table.purchaseInvoicePositionId,
    ),
    index('business_partner_portal_purchase_invoice_0_a_13_dcbc_a5a1d64fe6').on(table.definitionId),
    index('business_partner_portal_purchase_invoice_0_a_13_dcbc_2ec050fff9').on(
      table.valueOptionId,
    ),
    index('business_partner_portal_purchase_invoice_0_a_13_dcbc_bdb55f1fdc').on(
      table.valueOptionIds,
    ),
    uniqueIndex('business_partner_portal_purchase_invoice_0_a_13_dcbc_624e0d1810').on(
      table.purchaseInvoicePositionId,
      table.definitionId,
    ),
  ],
);
