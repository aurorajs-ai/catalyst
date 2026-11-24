/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { boolean, pgTable, primaryKey, smallint, uuid } from 'drizzle-orm/pg-core';

export const hubAppAccountTable = pgTable(
  'hub_app_account',
  {
    appId: uuid('app_id').notNull(),
    accountId: uuid('account_id').notNull(),
    isFavorite: boolean('is_favorite').notNull().default(false),
    x: smallint('x'),
    y: smallint('y'),
  },
  (table) => [primaryKey({ columns: [table.appId, table.accountId] })],
);
