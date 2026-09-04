/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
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

export const billerTransitTable = pgTable(
  'biller_transit',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    externalId: varchar('external_id', { length: 64 }).notNull(),
    deviceId: uuid('device_id').notNull(),
    customerId: uuid('customer_id').notNull(),
    eventType: varchar('event_type').notNull(),
    businessLine: varchar('business_line').notNull().default('HIGHWAY'),
    occurredAt: timestamp('occurred_at', { mode: 'string', withTimezone: true }).notNull(),
    description: varchar('description', { length: 255 }),
    baseAmount: numeric('base_amount', { precision: 12, scale: 2 }).notNull(),
    discountAmount: numeric('discount_amount', { precision: 12, scale: 2 }).notNull(),
    taxRate: numeric('tax_rate', { precision: 5, scale: 4 }).notNull(),
    netAmount: numeric('net_amount', { precision: 12, scale: 2 }).notNull(),
    grossAmount: numeric('gross_amount', { precision: 12, scale: 2 }).notNull(),
    entry: varchar('entry', { length: 255 }),
    route: varchar('route', { length: 255 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_transit_row_id').on(table.rowId),
    uniqueIndex('biller_transit_external_id').on(table.externalId),
    index('biller_transit_device_id').on(table.deviceId),
    index('biller_transit_customer_id').on(table.customerId),
  ],
);
