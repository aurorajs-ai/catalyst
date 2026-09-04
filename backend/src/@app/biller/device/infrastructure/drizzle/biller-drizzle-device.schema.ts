/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { bigint, index, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const billerDeviceTable = pgTable(
  'biller_device',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    customerId: uuid('customer_id').notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    tariffId: uuid('tariff_id').notNull(),
    feeMode: varchar('fee_mode').notNull().default('ANNUAL'),
    serialNumber: varchar('serial_number', { length: 64 }),
    licensePlate: varchar('license_plate', { length: 16 }),
    status: varchar('status').notNull().default('ACTIVE'),
    deliveredAt: timestamp('delivered_at', { mode: 'string', withTimezone: true }).notNull(),
    deregisteredAt: timestamp('deregistered_at', { mode: 'string', withTimezone: true }),
    payPerUseFrom: timestamp('pay_per_use_from', { mode: 'string', withTimezone: true }),
    payPerUseTo: timestamp('pay_per_use_to', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_device_row_id').on(table.rowId),
    index('biller_device_customer_id').on(table.customerId),
    uniqueIndex('biller_device_code').on(table.code),
    index('biller_device_tariff_id').on(table.tariffId),
    index('biller_device_status').on(table.status),
  ],
);
