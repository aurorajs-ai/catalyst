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
    accessTokenId: uuid('access_token_id'),
    refreshTokenId: uuid('refresh_token_id'),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: varchar('user_agent', { length: 255 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('row_id_key').on(table.rowId),
    index('grant_type_idx').on(table.grantType),
    index('account_id_idx').on(table.accountId),
    index('ip_address_idx').on(table.ipAddress),
    index('created_at_idx').on(table.createdAt),
  ],
);
