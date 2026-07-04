/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const iamPermissionRoleTable = pgTable(
  'iam_permission_role',
  {
    permissionId: uuid('permission_id').notNull(),
    roleId: uuid('role_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.permissionId, table.roleId] })],
);
