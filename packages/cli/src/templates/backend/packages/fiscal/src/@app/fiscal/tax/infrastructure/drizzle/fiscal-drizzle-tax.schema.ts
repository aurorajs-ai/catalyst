/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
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

export const fiscalTaxTable = pgTable(
  'fiscal_tax',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    externalId: varchar('external_id', { length: 64 }),
    code: varchar('code', { length: 64 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    percentage: numeric('percentage', { precision: 5, scale: 2 }).notNull(),
    taxGroupId: uuid('tax_group_id').notNull(),
    category: varchar('category').notNull(),
    scope: varchar('scope').notNull(),
    countryId: uuid('country_id').notNull(),
    administrativeAreaLevel1Id: uuid('administrative_area_level_1_id'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('fiscal_tax_row_id').on(table.rowId),
    index('fiscal_tax_external_id').on(table.externalId),
    uniqueIndex('fiscal_tax_code').on(table.code),
    index('fiscal_tax_tax_group_id').on(table.taxGroupId),
    index('fiscal_tax_scope').on(table.scope),
    index('fiscal_tax_country_id').on(table.countryId),
    index('fiscal_tax_administrative_area_level_1_id').on(table.administrativeAreaLevel1Id),
  ],
);
