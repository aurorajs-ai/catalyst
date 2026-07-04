/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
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
    rowId: bigint('row_id', { mode: 'number' }).notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    clientId: uuid('client_id').notNull(),
    accountId: uuid('account_id').notNull(),
    redirectUri: varchar('redirect_uri', { length: 2046 }).notNull(),
    scopes: json('scopes'),
    codeChallenge: varchar('code_challenge', { length: 128 }),
    codeChallengeMethod: varchar('code_challenge_method', { length: 16 }),
    expiresAt: timestamp('expires_at', { mode: 'string', withTimezone: true }).notNull(),
    isUsed: boolean('is_used').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('row_id_key').on(table.rowId),
    uniqueIndex('code_key').on(table.code),
    index('client_id_idx').on(table.clientId),
    index('account_id_idx').on(table.accountId),
    index('o_auth_auth_code_expires_at').on(table.expiresAt),
  ],
);
