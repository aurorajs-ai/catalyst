/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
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

export const businessPartnerPortalExtractionTemplateFieldTable = pgTable(
  'business_partner_portal_extraction_template_field',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    extractionFieldId: uuid('extraction_field_id').notNull(),
    isRequired: boolean('is_required').notNull().default(false),
    context: text('context'),
    admittedValues: varchar('admitted_values', { length: 128 }).array(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_extraction_template_field_row_id').on(table.rowId),
    uniqueIndex('bpp_extraction_template_field_extraction_field_id').on(table.extractionFieldId),
  ],
);
