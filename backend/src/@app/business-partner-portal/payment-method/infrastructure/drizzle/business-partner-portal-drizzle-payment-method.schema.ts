/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalPaymentMethodTable = pgTable(
  'business_partner_portal_payment_method',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    externalId: varchar('external_id', { length: 64 }),
    code: varchar('code', { length: 64 }),
    name: varchar('name', { length: 128 }).notNull(),
    description: text('description'),
    type: varchar('type').notNull().default('ELECTRONIC'),
    direction: varchar('direction').notNull(),
    isAccountNumberRequired: boolean('is_account_number_required').notNull().default(false),
    isRoutingInfoRequired: boolean('is_routing_info_required').notNull().default(false),
    isRecurringSupported: boolean('is_recurring_supported').notNull().default(false),
    sort: smallint('sort'),
    isActive: boolean('is_active').notNull().default(true),
    meta: jsonb('meta'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_payment_method_row_id').on(table.rowId),
    index('bpp_payment_method_external_id').on(table.externalId),
    uniqueIndex('bpp_payment_method_code').on(table.code),
  ],
);
