/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const iamTenantAccountTable = pgTable(
  'iam_tenant_account',
  {
    tenantId: uuid('tenant_id').notNull(),
    accountId: uuid('account_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.tenantId, table.accountId] })],
);
