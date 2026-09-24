/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import {
  bigint,
  char,
  index,
  json,
  numeric,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const commonCountryTable = pgTable(
  'common_country',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    iso3166Alpha2: char('iso_3166_alpha_2', { length: 2 }).notNull(),
    iso3166Alpha3: char('iso_3166_alpha_3', { length: 3 }).notNull(),
    iso3166Numeric: char('iso_3166_numeric', { length: 3 }).notNull(),
    externalId: varchar('external_id', { length: 64 }),
    prefix: varchar('prefix', { length: 5 }),
    image: varchar('image', { length: 1022 }),
    sort: smallint('sort'),
    administrativeAreas: json('administrative_areas'),
    latitude: numeric('latitude', { precision: 16, scale: 14 }),
    longitude: numeric('longitude', { precision: 17, scale: 14 }),
    zoom: smallint('zoom'),
    mapType: varchar('map_type'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
    translatedLocales: varchar('translated_locales', { length: 10 }).array(),
  },
  (table) => [
    uniqueIndex('common_country_row_id').on(table.rowId),
    index('common_country_iso_3166_alpha_2').on(table.iso3166Alpha2),
    index('common_country_iso_3166_alpha_3').on(table.iso3166Alpha3),
    index('common_country_iso_3166_numeric').on(table.iso3166Numeric),
    index('common_country_external_id').on(table.externalId),
  ],
);
