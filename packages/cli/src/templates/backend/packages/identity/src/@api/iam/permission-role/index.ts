/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission-role.module.yaml
 */
// 1 - export DTOs
export { IamPermissionRoleDto } from './dto/iam-permission-role.dto.js';
export { IamUpdatePermissionRoleByIdDto } from './dto/iam-update-permission-role-by-id.dto.js';
export { IamUpdatePermissionsRolesDto } from './dto/iam-update-permissions-roles.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  IamCreatePermissionsRolesResolver,
  IamDeletePermissionsRolesResolver,
  IamGetPermissionsRolesResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { IamCreatePermissionsRolesResolver } from './resolvers/iam-create-permissions-roles.resolver.js';
import { IamDeletePermissionsRolesResolver } from './resolvers/iam-delete-permissions-roles.resolver.js';
import { IamGetPermissionsRolesResolver } from './resolvers/iam-get-permissions-roles.resolver.js';

export const IamPermissionRoleApiControllers = [];

export const IamPermissionRoleApiResolvers = [
  IamCreatePermissionsRolesResolver,
  IamGetPermissionsRolesResolver,
  IamDeletePermissionsRolesResolver,
];
