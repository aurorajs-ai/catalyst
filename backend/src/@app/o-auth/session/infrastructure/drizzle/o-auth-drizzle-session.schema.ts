/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import { boolean, index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

export const oAuthSessionTable = pgTable(
  'o_auth_session',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    isRevoked: boolean('is_revoked').notNull().default(false),
    expiresAt: timestamp('expires_at', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [index('o_auth_session_account_id').on(table.accountId)],
);
