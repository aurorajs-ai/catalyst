/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import {
  bigint,
  boolean,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const iamTenantTable = pgTable(
  'iam_tenant',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    parentId: uuid('parent_id'),
    name: varchar('name', { length: 128 }).notNull(),
    code: varchar('code', { length: 64 }),
    logo: jsonb('logo'),
    isActive: boolean('is_active').notNull().default(false),
    meta: jsonb('meta'),
    managedBy: varchar('managed_by', { length: 64 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('iam_tenant_row_id').on(table.rowId),
    uniqueIndex('iam_tenant_code').on(table.code),
  ],
);
