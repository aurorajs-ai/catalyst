/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalPartnerAddressTable = pgTable(
  'business_partner_portal_partner_address',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    externalId: varchar('external_id', { length: 64 }),
    tenantId: uuid('tenant_id').notNull(),
    businessPartnerId: uuid('business_partner_id').notNull(),
    type: varchar('type').notNull().default('OFFICE'),
    label: varchar('label', { length: 128 }),
    addressLine1: varchar('address_line_1', { length: 255 }).notNull(),
    addressLine2: varchar('address_line_2', { length: 255 }),
    city: varchar('city', { length: 128 }).notNull(),
    postalCode: varchar('postal_code', { length: 64 }),
    countryId: uuid('country_id').notNull(),
    administrativeAreaLevel1Id: uuid('administrative_area_level_1_id'),
    administrativeAreaLevel2Id: uuid('administrative_area_level_2_id'),
    administrativeAreaLevel3Id: uuid('administrative_area_level_3_id'),
    latitude: numeric('latitude', { precision: 9, scale: 7 }),
    longitude: numeric('longitude', { precision: 10, scale: 7 }),
    isPrimary: boolean('is_primary').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    notes: text('notes'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_partner_addr_row_id').on(table.rowId),
    index('bpp_partner_addr_external_id').on(table.externalId),
    index('bpp_partner_addr_tenant_id').on(table.tenantId),
    index('bpp_partner_addr_bp_id').on(table.businessPartnerId),
    index('bpp_partner_addr_country_id').on(table.countryId),
    index('bpp_partner_addr_admin_area_lvl_1_id').on(table.administrativeAreaLevel1Id),
    index('bpp_partner_addr_admin_area_lvl_2_id').on(table.administrativeAreaLevel2Id),
    index('bpp_partner_addr_admin_area_lvl_3_id').on(table.administrativeAreaLevel3Id),
  ],
);
