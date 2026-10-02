/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { iamAccountTable } from '@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.js';
import {
  bigint,
  boolean,
  integer,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const iamUserTable = pgTable(
  'iam_user',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => iamAccountTable.id),
    name: varchar('name', { length: 128 }).notNull(),
    surname: varchar('surname', { length: 255 }),
    avatar: varchar('avatar', { length: 255 }),
    mobile: varchar('mobile', { length: 64 }),
    langId: uuid('lang_id'),
    password: varchar('password', { length: 255 }).notNull(),
    isTwoFactorAuthenticationEnabled: boolean('is_two_factor_authentication_enabled')
      .notNull()
      .default(false),
    twoFactorAuthenticationSecret: varchar('two_factor_authentication_secret', { length: 32 }),
    rememberToken: varchar('remember_token', { length: 255 }),
    meta: jsonb('meta'),
    failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
    lockedUntil: timestamp('locked_until', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [uniqueIndex('iam_user_row_id').on(table.rowId)],
);
