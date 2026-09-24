/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-3.aurora.yaml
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

export const commonAdministrativeAreaLevel3Table = pgTable(
  'common_administrative_area_level_3',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    countryId: uuid('country_id').notNull(),
    administrativeAreaLevel1Id: uuid('administrative_area_level_1_id').notNull(),
    administrativeAreaLevel2Id: uuid('administrative_area_level_2_id').notNull(),
    code: varchar('code', { length: 8 }).notNull(),
    externalId: varchar('external_id', { length: 64 }),
    name: varchar('name', { length: 128 }).notNull(),
    slug: varchar('slug', { length: 128 }).notNull(),
    latitude: numeric('latitude', { precision: 16, scale: 14 }),
    longitude: numeric('longitude', { precision: 17, scale: 14 }),
    zoom: smallint('zoom'),
    mapType: varchar('map_type'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('common_administrative_area_level_3_row_id').on(table.rowId),
    uniqueIndex('common_administrative_area_level_3_code').on(table.code),
    uniqueIndex('common_administrative_area_level_3_external_id').on(table.externalId),
    index('common_administrative_area_level_3_name').on(table.name),
    index('common_administrative_area_level_3_slug').on(table.slug),
  ],
);
