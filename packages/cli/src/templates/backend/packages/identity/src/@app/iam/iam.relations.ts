/**
 * @aurora-catalyst-generated
 * @source blueprint/iam
 */
import { defineRelations } from 'drizzle-orm';

import { iamAccountTable } from '@app/iam/account/index.js';
import { iamBoundedContextTable } from '@app/iam/bounded-context/index.js';
import { iamPermissionRoleTable } from '@app/iam/permission-role/index.js';
import { iamPermissionTable } from '@app/iam/permission/index.js';
import { iamRoleAccountTable } from '@app/iam/role-account/index.js';
import { iamRoleTable } from '@app/iam/role/index.js';
import { iamTagTable } from '@app/iam/tag/index.js';
import { iamTenantAccountTable } from '@app/iam/tenant-account/index.js';
import { iamTenantTable } from '@app/iam/tenant/index.js';
import { iamUserTable } from '@app/iam/user/index.js';

export const iamSchema = {
  iamAccount: iamAccountTable,
  iamRoleAccount: iamRoleAccountTable,
  iamTenantAccount: iamTenantAccountTable,
  iamBoundedContext: iamBoundedContextTable,
  iamPermission: iamPermissionTable,
  iamPermissionRole: iamPermissionRoleTable,
  iamRole: iamRoleTable,
  iamTag: iamTagTable,
  iamTenant: iamTenantTable,
  iamUser: iamUserTable,
};

export const iamRelations = defineRelations(iamSchema, (r) => ({
  iamAccount: {
    roles: r.many.iamRole({
      from: r.iamAccount.id.through(r.iamRoleAccount.accountId),
      to: r.iamRole.id.through(r.iamRoleAccount.roleId),
    }),
    tenants: r.many.iamTenant({
      from: r.iamAccount.id.through(r.iamTenantAccount.accountId),
      to: r.iamTenant.id.through(r.iamTenantAccount.tenantId),
    }),
    user: r.one.iamUser(),
  },
  iamRoleAccount: {
    role: r.one.iamRole({
      from: r.iamRoleAccount.roleId,
      to: r.iamRole.id,
    }),
    account: r.one.iamAccount({
      from: r.iamRoleAccount.accountId,
      to: r.iamAccount.id,
    }),
  },
  iamTenantAccount: {
    tenant: r.one.iamTenant({
      from: r.iamTenantAccount.tenantId,
      to: r.iamTenant.id,
    }),
    account: r.one.iamAccount({
      from: r.iamTenantAccount.accountId,
      to: r.iamAccount.id,
    }),
  },
  iamBoundedContext: {
    permissions: r.many.iamPermission(),
  },
  iamPermission: {
    boundedContext: r.one.iamBoundedContext({
      from: r.iamPermission.boundedContextId,
      to: r.iamBoundedContext.id,
    }),
    roles: r.many.iamRole({
      from: r.iamPermission.id.through(r.iamPermissionRole.permissionId),
      to: r.iamRole.id.through(r.iamPermissionRole.roleId),
    }),
  },
  iamPermissionRole: {
    permission: r.one.iamPermission({
      from: r.iamPermissionRole.permissionId,
      to: r.iamPermission.id,
    }),
    role: r.one.iamRole({
      from: r.iamPermissionRole.roleId,
      to: r.iamRole.id,
    }),
  },
  iamRole: {
    permissions: r.many.iamPermission({
      from: r.iamRole.id.through(r.iamPermissionRole.roleId),
      to: r.iamPermission.id.through(r.iamPermissionRole.permissionId),
    }),
    accounts: r.many.iamAccount({
      from: r.iamRole.id.through(r.iamRoleAccount.roleId),
      to: r.iamAccount.id.through(r.iamRoleAccount.accountId),
    }),
  },
  iamTag: {},
  iamTenant: {
    parent: r.one.iamTenant({
      from: r.iamTenant.parentId,
      to: r.iamTenant.id,
    }),
    accounts: r.many.iamAccount({
      from: r.iamTenant.id.through(r.iamTenantAccount.tenantId),
      to: r.iamAccount.id.through(r.iamTenantAccount.accountId),
    }),
  },
  iamUser: {
    account: r.one.iamAccount({
      from: r.iamUser.accountId,
      to: r.iamAccount.id,
    }),
  },
  iamTagCustomFieldValue: {
    tag: r.one.iamTag(),
  },
}));
