/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import {
  bigint,
  boolean,
  char,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalPaymentCollectionModeTable = pgTable(
  'business_partner_portal_payment_collection_mode',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    businessPartnerId: uuid('business_partner_id').notNull(),
    paymentModeId: uuid('payment_mode_id').notNull(),
    label: varchar('label', { length: 128 }),
    accountNumber: varchar('account_number', { length: 128 }),
    accountHolderName: varchar('account_holder_name', { length: 128 }),
    bankName: varchar('bank_name', { length: 128 }),
    routingNumber: varchar('routing_number', { length: 64 }),
    iban: varchar('iban', { length: 34 }),
    swiftCode: varchar('swift_code', { length: 11 }),
    currencyCode: char('currency_code', { length: 3 }),
    expirationDate: timestamp('expiration_date', { mode: 'string', withTimezone: true }),
    isPrimary: boolean('is_primary').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    notes: text('notes'),
    lastUsedAt: timestamp('last_used_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_pay_coll_mode_row_id').on(table.rowId),
    index('bpp_pay_coll_mode_bp_id').on(table.businessPartnerId),
    index('bpp_pay_coll_mode_payment_mode_id').on(table.paymentModeId),
  ],
);
