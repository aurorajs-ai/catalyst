/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { bigint, index, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const oAuthCredentialTable = pgTable(
  'o_auth_credential',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull(),
    grantType: varchar('grant_type').notNull(),
    accountId: uuid('account_id').notNull(),
    impersonatorAccountId: uuid('impersonator_account_id'),
    accessTokenId: uuid('access_token_id'),
    refreshTokenId: uuid('refresh_token_id'),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: varchar('user_agent', { length: 255 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('o_auth_credential_row_id').on(table.rowId),
    index('o_auth_credential_grant_type').on(table.grantType),
    index('o_auth_credential_account_id').on(table.accountId),
    index('o_auth_credential_impersonator_account_id').on(table.impersonatorAccountId),
    index('o_auth_credential_ip_address').on(table.ipAddress),
    index('o_auth_credential_created_at').on(table.createdAt),
  ],
);
