/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  bigint,
  boolean,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalPartnerExtractionFieldTable = pgTable(
  'business_partner_portal_partner_extraction_field',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    businessPartnerId: uuid('business_partner_id').notNull(),
    extractionFieldId: uuid('extraction_field_id').notNull(),
    isRequired: boolean('is_required').notNull().default(false),
    context: text('context'),
    admittedValues: varchar('admitted_values', { length: 128 }).array(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_partner_extraction_field_row_id').on(table.rowId),
    uniqueIndex('bpp_partner_extraction_field_owner_field').on(
      table.businessPartnerId,
      table.extractionFieldId,
    ),
  ],
);
