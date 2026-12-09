/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import {
  bigint,
  index,
  json,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalBusinessPartnerTable = pgTable(
  'business_partner_portal_business_partner',
  {
    id: uuid('id').primaryKey(),
    tenantId: uuid('tenant_id').notNull(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    externalId: varchar('external_id', { length: 64 }),
    type: varchar('type').array().notNull().default(['OTHER']),
    tin: varchar('tin', { length: 64 }),
    tinKeys: varchar('tin_keys', { length: 255 }).array(),
    purchasesFiscalPositionId: uuid('purchases_fiscal_position_id'),
    email: varchar('email', { length: 128 }),
    website: varchar('website', { length: 1022 }),
    phone: varchar('phone', { length: 64 }),
    phoneCountryPrefix: varchar('phone_country_prefix', { length: 4 }),
    phoneSanitized: varchar('phone_sanitized', { length: 64 }),
    meta: json('meta'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_business_partner_row_id').on(table.rowId),
    index('bpp_business_partner_external_id').on(table.externalId),
    index('bpp_business_partner_type').using('GIN', table.type),
    index('bpp_business_partner_tin').on(table.tin),
    index('bpp_business_partner_tin_keys').using('GIN', table.tinKeys),
    index('bpp_business_partner_purchases_fiscal_position_id').on(table.purchasesFiscalPositionId),
    index('bpp_business_partner_email').on(table.email),
  ],
);
