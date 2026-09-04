/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import {
  bigint,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const billerTariffTable = pgTable(
  'biller_tariff',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    feeAmount: numeric('fee_amount', { precision: 12, scale: 2 }).notNull(),
    feeMode: varchar('fee_mode').notNull(),
    validFrom: timestamp('valid_from', { mode: 'string', withTimezone: true }).notNull(),
    validTo: timestamp('valid_to', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [uniqueIndex('biller_tariff_row_id').on(table.rowId)],
);
