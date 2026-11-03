/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { iamPermissionTable } from '@app/iam/permission/infrastructure/drizzle/iam-drizzle-permission.schema.js';
import { iamRoleTable } from '@app/iam/role/infrastructure/drizzle/iam-drizzle-role.schema.js';
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const iamPermissionRoleTable = pgTable(
  'iam_permission_role',
  {
    permissionId: uuid('permission_id')
      .notNull()
      .references(() => iamPermissionTable.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    roleId: uuid('role_id')
      .notNull()
      .references(() => iamRoleTable.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.permissionId, table.roleId] })],
);
