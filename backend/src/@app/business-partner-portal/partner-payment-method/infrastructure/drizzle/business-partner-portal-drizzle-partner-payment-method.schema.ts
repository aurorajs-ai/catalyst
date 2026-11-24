/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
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
    accountNumber: text('account_number'),
    accountHolderName: varchar('account_holder_name', { length: 128 }),
    bankName: varchar('bank_name', { length: 128 }),
    routingNumber: text('routing_number'),
    iban: text('iban'),
    swiftCode: text('swift_code'),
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
