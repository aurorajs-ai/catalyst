/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import {
  bigint,
  index,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const billerChargeTable = pgTable(
  'biller_charge',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    customerId: uuid('customer_id').notNull(),
    deviceId: uuid('device_id'),
    concept: varchar('concept', { length: 255 }).notNull(),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    chargedAt: timestamp('charged_at', { mode: 'string', withTimezone: true }).notNull(),
    billedAt: timestamp('billed_at', { mode: 'string', withTimezone: true }),
    billedByBillingRunId: uuid('billed_by_billing_run_id'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_charge_row_id').on(table.rowId),
    index('biller_charge_customer_id').on(table.customerId),
    index('biller_charge_device_id').on(table.deviceId),
    index('biller_charge_billed_by_billing_run_id').on(table.billedByBillingRunId),
  ],
);
