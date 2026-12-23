/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import {
  boolean,
  char,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const oAuthBrowserSessionTable = pgTable(
  'o_auth_browser_session',
  {
    id: uuid('id').primaryKey(),
    tokenHash: char('token_hash', { length: 64 }).notNull(),
    accountId: uuid('account_id').notNull(),
    accessToken: text('access_token').notNull(),
    refreshToken: text('refresh_token').notNull(),
    accessTokenExpiresAt: timestamp('access_token_expires_at', {
      mode: 'string',
      withTimezone: true,
    }).notNull(),
    impersonatedAccountId: uuid('impersonated_account_id'),
    impersonationAccessToken: text('impersonation_access_token'),
    impersonationExpiresAt: timestamp('impersonation_expires_at', {
      mode: 'string',
      withTimezone: true,
    }),
    identityKey: varchar('identity_key', { length: 64 }).notNull(),
    renewalLeaseExpiresAt: timestamp('renewal_lease_expires_at', {
      mode: 'string',
      withTimezone: true,
    }),
    isRevoked: boolean('is_revoked').notNull().default(false),
    expiresAt: timestamp('expires_at', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('o_auth_browser_session_token_hash').on(table.tokenHash),
    index('o_auth_browser_session_account_id').on(table.accountId),
    index('o_auth_browser_session_expires_at').on(table.expiresAt),
  ],
);
