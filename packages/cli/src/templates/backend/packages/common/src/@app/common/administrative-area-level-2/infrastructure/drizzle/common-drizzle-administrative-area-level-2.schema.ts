/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  bigint,
  index,
  numeric,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const commonAdministrativeAreaLevel2Table = pgTable(
  'common_administrative_area_level_2',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    countryId: uuid('country_id').notNull(),
    administrativeAreaLevel1Id: uuid('administrative_area_level_1_id').notNull(),
    code: varchar('code', { length: 8 }).notNull(),
    externalId: varchar('external_id', { length: 64 }),
    name: varchar('name', { length: 128 }).notNull(),
    slug: varchar('slug', { length: 128 }).notNull(),
    latitude: numeric('latitude', { precision: 9, scale: 7 }),
    longitude: numeric('longitude', { precision: 10, scale: 7 }),
    zoom: smallint('zoom'),
    mapType: varchar('map_type'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('common_administrative_area_level_2_row_id').on(table.rowId),
    uniqueIndex('common_administrative_area_level_2_code').on(table.code),
    uniqueIndex('common_administrative_area_level_2_external_id').on(table.externalId),
    index('common_administrative_area_level_2_name').on(table.name),
    index('common_administrative_area_level_2_slug').on(table.slug),
  ],
);
