/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import {
  bigint,
  boolean,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const partnerPartnerReplicaTable = pgTable(
  'partner_partner_replica',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull(),
    businessPartner: varchar('business_partner', { length: 10 }).notNull(),
    name: varchar('name', { length: 255 }),
    active: boolean('active').notNull().default(true),
    addressCity: varchar('address_city', { length: 128 }),
    addressCountry: varchar('address_country', { length: 3 }),
    syncedAt: timestamp('synced_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('partner_partner_replica_row_id').on(table.rowId),
    uniqueIndex('partner_partner_replica_business_partner').on(table.businessPartner),
  ],
);
