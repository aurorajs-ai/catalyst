/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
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

export const oAuthApplicationTable = pgTable(
  'o_auth_application',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    tokenEndpointAuthMethod: varchar('token_endpoint_auth_method')
      .notNull()
      .default('CLIENT_SECRET_BASIC'),
    secret: varchar('secret', { length: 255 }),
    isMaster: boolean('is_master').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('o_auth_application_row_id').on(table.rowId),
    uniqueIndex('o_auth_application_code').on(table.code),
  ],
);
