/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import {
  bigint,
  boolean,
  char,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const oAuthRefreshTokenTable = pgTable(
  'o_auth_refresh_token',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    accessTokenId: uuid('access_token_id').notNull(),
    tokenHash: char('token_hash', { length: 64 }).notNull(),
    familyId: uuid('family_id').notNull(),
    isRevoked: boolean('is_revoked').notNull().default(false),
    expiresAt: timestamp('expires_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('o_auth_refresh_token_row_id').on(table.rowId),
    index('o_auth_refresh_token_access_token_id').on(table.accessTokenId),
    uniqueIndex('o_auth_refresh_token_token_hash').on(table.tokenHash),
    index('o_auth_refresh_token_family_id').on(table.familyId),
  ],
);
