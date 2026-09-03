/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import {
  bigint,
  boolean,
  index,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const billerPromotionTable = pgTable(
  'biller_promotion',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    deviceId: uuid('device_id').notNull(),
    description: varchar('description', { length: 510 }),
    scope: varchar('scope').notNull().default('DEVICE'),
    ruleType: varchar('rule_type').notNull(),
    ruleValue: numeric('rule_value', { precision: 12, scale: 2 }),
    startsAt: timestamp('starts_at', { mode: 'string', withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { mode: 'string', withTimezone: true }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_promotion_row_id').on(table.rowId),
    index('biller_promotion_code').on(table.code),
    index('biller_promotion_device_id').on(table.deviceId),
  ],
);
