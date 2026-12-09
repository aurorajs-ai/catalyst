/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { bigint, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const businessPartnerPortalExtractionFieldTable = pgTable(
  'business_partner_portal_extraction_field',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    scope: varchar('scope').notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    origin: varchar('origin').notNull(),
    context: text('context'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_extraction_field_row_id').on(table.rowId),
    uniqueIndex('bpp_extraction_field_scope_origin_code').on(table.scope, table.origin, table.code),
  ],
);
