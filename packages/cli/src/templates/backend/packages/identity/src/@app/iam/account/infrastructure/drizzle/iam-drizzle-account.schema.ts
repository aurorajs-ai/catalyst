/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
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
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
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
    dAncestorTenants: uuid('d_ancestor_tenants').array().notNull().default([]),
    hasAddChildTenants: boolean('has_add_child_tenants').notNull().default(false),
    meta: jsonb('meta'),
    managedBy: varchar('managed_by', { length: 64 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('iam_account_row_id').on(table.rowId),
    uniqueIndex('iam_account_code').on(table.code),
    uniqueIndex('iam_account_email').on(table.email),
    uniqueIndex('iam_account_username').on(table.username),
    index('iam_account_tags').using('GIN', table.tags),
  ],
);
