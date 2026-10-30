/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-payment-method.aurora.yaml
 */
import {
  bigint,
  boolean,
  char,
  date,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalPartnerPaymentMethodTable = pgTable(
  'business_partner_portal_partner_payment_method',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    businessPartnerId: uuid('business_partner_id').notNull(),
    paymentMethodId: uuid('payment_method_id').notNull(),
    label: varchar('label', { length: 128 }),
    accountNumber: varchar('account_number', { length: 128 }),
    accountHolderName: varchar('account_holder_name', { length: 128 }),
    bankName: varchar('bank_name', { length: 128 }),
    routingNumber: varchar('routing_number', { length: 64 }),
    iban: varchar('iban', { length: 34 }),
    swiftCode: varchar('swift_code', { length: 11 }),
    currencyCode: char('currency_code', { length: 3 }),
    expirationDate: date('expiration_date', { mode: 'string' }),
    isPrimary: boolean('is_primary').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    notes: text('notes'),
    lastUsedAt: timestamp('last_used_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_partner_payment_method_row_id').on(table.rowId),
    index('bpp_partner_payment_method_bp_id').on(table.businessPartnerId),
    index('bpp_partner_payment_method_payment_method_id').on(table.paymentMethodId),
  ],
);
