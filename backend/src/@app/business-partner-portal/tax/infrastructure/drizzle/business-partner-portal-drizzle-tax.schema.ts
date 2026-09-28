/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import {
  bigint,
  boolean,
  index,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalTaxTable = pgTable(
  'business_partner_portal_tax',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    externalId: varchar('external_id', { length: 64 }),
    code: varchar('code', { length: 64 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    percentage: numeric('percentage', { precision: 5, scale: 2 }).notNull(),
    taxGroup: varchar('tax_group', { length: 32 }).notNull(),
    category: varchar('category').notNull(),
    scope: varchar('scope').notNull(),
    countryId: uuid('country_id').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_tax_row_id').on(table.rowId),
    index('bpp_tax_external_id').on(table.externalId),
    uniqueIndex('bpp_tax_code').on(table.code),
    index('bpp_tax_tax_group').on(table.taxGroup),
    index('bpp_tax_scope').on(table.scope),
    index('bpp_tax_country_id').on(table.countryId),
  ],
);
