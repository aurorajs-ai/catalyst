/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import {
  bigint,
  boolean,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const oAuthClientTable = pgTable(
  'o_auth_client',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    grantType: varchar('grant_type').notNull(),
    scopeOptions: varchar('scope_options', { length: 255 }).array(),
    name: varchar('name', { length: 128 }).notNull(),
    isMaster: boolean('is_master').notNull().default(false),
    authUrl: varchar('auth_url', { length: 2046 }),
    redirect: varchar('redirect', { length: 2046 }),
    accessTokenLifetimeSeconds: integer('access_token_lifetime_seconds'),
    refreshTokenLifetimeSeconds: integer('refresh_token_lifetime_seconds'),
    isActive: boolean('is_active').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [uniqueIndex('o_auth_client_row_id').on(table.rowId)],
);
