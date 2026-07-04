/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import {
  bigint,
  boolean,
  index,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const iamAccountTable = pgTable(
  'iam_account',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull(),
    type: varchar('type').notNull(),
    code: varchar('code', { length: 64 }),
    email: varchar('email', { length: 128 }),
    username: varchar('username', { length: 128 }).notNull(),
    isActive: boolean('is_active').notNull().default(false),
    clientId: uuid('client_id').notNull(),
    tags: varchar('tags', { length: 255 }).array(),
    scopes: varchar('scopes', { length: 255 }).array(),
    dApplicationCodes: varchar('d_application_codes', { length: 255 }).array().notNull(),
    dPermissions: jsonb('d_permissions').notNull(),
    dTenants: uuid('d_tenants').array().notNull(),
    meta: jsonb('meta'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('row_id_key').on(table.rowId),
    uniqueIndex('code_key').on(table.code),
    uniqueIndex('email_key').on(table.email),
    uniqueIndex('username_key').on(table.username),
    index('tags_idx').using('GIN', table.tags),
  ],
);
