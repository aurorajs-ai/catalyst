/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import {
  bigint,
  boolean,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const iamRoleTable = pgTable(
  'iam_role',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    code: varchar('code', { length: 64 }),
    defaultRedirection: varchar('default_redirection', { length: 2046 }),
    hasHiddenVerticalNavigation: boolean('has_hidden_vertical_navigation').default(false),
    isMaster: boolean('is_master').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('iam_role_row_id').on(table.rowId),
    uniqueIndex('iam_role_code').on(table.code),
  ],
);
