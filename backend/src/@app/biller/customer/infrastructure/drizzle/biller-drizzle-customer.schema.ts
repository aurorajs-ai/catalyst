/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import {
  bigint,
  boolean,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const billerCustomerTable = pgTable(
  'biller_customer',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    surname: varchar('surname', { length: 128 }).notNull(),
    taxId: varchar('tax_id', { length: 64 }),
    address: varchar('address', { length: 255 }),
    postalCode: varchar('postal_code', { length: 16 }),
    city: varchar('city', { length: 128 }),
    country: varchar('country', { length: 128 }),
    iban: varchar('iban', { length: 36 }),
    billingCycleId: uuid('billing_cycle_id').notNull(),
    status: varchar('status').notNull().default('ACTIVE'),
    registeredAt: timestamp('registered_at', { mode: 'string', withTimezone: true }),
    deregisteredAt: timestamp('deregistered_at', { mode: 'string', withTimezone: true }),
    email: varchar('email', { length: 128 }),
    isBillingFailureSimulated: boolean('is_billing_failure_simulated').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_customer_row_id').on(table.rowId),
    uniqueIndex('biller_customer_code').on(table.code),
    index('biller_customer_billing_cycle_id').on(table.billingCycleId),
    index('biller_customer_status').on(table.status),
  ],
);
