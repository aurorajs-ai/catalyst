/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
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
import { businessPartnerPortalLegalEntityTable } from './business-partner-portal-drizzle-legal-entity.schema.js';

/**
 * Custom-field value satellite table for BusinessPartnerPortalLegalEntity (hasCustomFields: true).
 * One row per (parent, custom-field definition) pair — see design.md D2 of the
 * add-custom-fields change. `definitionId` is a soft reference (no FK
 * constraint): the target definition row is owned by a different, dynamic
 * (tenant-authored) aggregate.
 */
export const businessPartnerPortalLegalEntityCustomFieldValueTable = pgTable(
  'business_partner_portal_legal_entity_cust_984ae6d229',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(),
    legalEntityId: uuid('legal_entity_id')
      .notNull()
      .references(() => businessPartnerPortalLegalEntityTable.id, { onDelete: 'cascade' }),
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
    index('business_partner_portal_legal_entity_cust_984_ae_6_d_1c5d659a35').on(
      table.legalEntityId,
    ),
    index('business_partner_portal_legal_entity_cust_984_ae_6_d_a102098f5c').on(table.definitionId),
    index('business_partner_portal_legal_entity_cust_984_ae_6_d_f29989a079').on(
      table.valueOptionId,
    ),
    index('business_partner_portal_legal_entity_cust_984_ae_6_d_0878d32485').on(
      table.valueOptionIds,
    ),
    uniqueIndex('business_partner_portal_legal_entity_cust_984_ae_6_d_0c5ecdffb2').on(
      table.legalEntityId,
      table.definitionId,
    ),
  ],
);
