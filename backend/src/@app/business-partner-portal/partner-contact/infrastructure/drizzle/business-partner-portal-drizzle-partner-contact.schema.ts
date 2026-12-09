/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalPartnerContactTable = pgTable(
  'business_partner_portal_partner_contact',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    tenantId: uuid('tenant_id').notNull(),
    businessPartnerId: uuid('business_partner_id').notNull(),
    firstName: varchar('first_name', { length: 128 }).notNull(),
    lastName: varchar('last_name', { length: 128 }).notNull(),
    position: varchar('position', { length: 128 }),
    department: varchar('department', { length: 128 }),
    email: varchar('email', { length: 128 }).notNull(),
    phone: varchar('phone', { length: 64 }),
    phoneCountryPrefix: varchar('phone_country_prefix', { length: 4 }),
    phoneSanitized: varchar('phone_sanitized', { length: 64 }),
    mobile: varchar('mobile', { length: 64 }),
    mobileCountryPrefix: varchar('mobile_country_prefix', { length: 4 }),
    mobileSanitized: varchar('mobile_sanitized', { length: 64 }),
    isPrincipal: boolean('is_principal').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    isUser: boolean('is_user').notNull().default(false),
    accountId: uuid('account_id'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_partner_contact_row_id').on(table.rowId),
    index('bpp_partner_contact_tenant_id').on(table.tenantId),
    index('bpp_partner_contact_bp_id').on(table.businessPartnerId),
    index('bpp_partner_contact_last_name').on(table.lastName),
    index('bpp_partner_contact_email').on(table.email),
    uniqueIndex('bpp_partner_contact_account_id').on(table.accountId),
  ],
);
