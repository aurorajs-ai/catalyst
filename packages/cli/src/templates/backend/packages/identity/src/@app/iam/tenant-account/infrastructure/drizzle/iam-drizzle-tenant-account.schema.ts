/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant-account.module.yaml
 */
import { iamAccountTable } from '@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.js';
import { iamTenantTable } from '@app/iam/tenant/infrastructure/drizzle/iam-drizzle-tenant.schema.js';
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const iamTenantAccountTable = pgTable(
  'iam_tenant_account',
  {
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => iamTenantTable.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    accountId: uuid('account_id')
      .notNull()
      .references(() => iamAccountTable.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.tenantId, table.accountId] })],
);
