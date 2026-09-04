/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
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

export const billerServiceTable = pgTable(
  'biller_service',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    requestId: varchar('request_id', { length: 64 }).notNull(),
    customerId: uuid('customer_id').notNull(),
    deviceCode: varchar('device_code', { length: 64 }),
    serviceType: varchar('service_type').notNull(),
    occurredAt: timestamp('occurred_at', { mode: 'string', withTimezone: true }).notNull(),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    discountAmount: numeric('discount_amount', { precision: 12, scale: 2 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_service_row_id').on(table.rowId),
    uniqueIndex('biller_service_request_id').on(table.requestId),
    index('biller_service_customer_id').on(table.customerId),
  ],
);
