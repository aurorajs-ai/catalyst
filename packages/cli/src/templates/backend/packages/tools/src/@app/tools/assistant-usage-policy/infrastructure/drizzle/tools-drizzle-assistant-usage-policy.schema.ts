/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { iamRoleTable } from '@app/iam/role/infrastructure/drizzle/iam-drizzle-role.schema.js';
import { bigint, integer, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export const toolsAssistantUsagePolicyTable = pgTable(
  'tools_assistant_usage_policy',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    roleId: uuid('role_id')
      .notNull()
      .references(() => iamRoleTable.id, { onDelete: 'cascade' }),
    monthlyTokenLimit: integer('monthly_token_limit').notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_assistant_usage_policy_row_id').on(table.rowId),
    uniqueIndex('tools_assistant_usage_policy_role_id').on(table.roleId),
  ],
);
