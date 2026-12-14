/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  json,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const oAuthAuthorizationCodeTable = pgTable(
  'o_auth_authorization_code',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    clientId: uuid('client_id').notNull(),
    accountId: uuid('account_id').notNull(),
    redirectUri: varchar('redirect_uri', { length: 2046 }).notNull(),
    scopes: json('scopes'),
    codeChallenge: varchar('code_challenge', { length: 128 }),
    codeChallengeMethod: varchar('code_challenge_method', { length: 16 }),
    resource: varchar('resource', { length: 2046 }),
    expiresAt: timestamp('expires_at', { mode: 'string', withTimezone: true }).notNull(),
    isUsed: boolean('is_used').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('o_auth_authorization_code_row_id').on(table.rowId),
    uniqueIndex('o_auth_authorization_code_code').on(table.code),
    index('o_auth_authorization_code_client_id').on(table.clientId),
    index('o_auth_authorization_code_account_id').on(table.accountId),
    index('o_auth_auth_code_expires_at').on(table.expiresAt),
  ],
);
