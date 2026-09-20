/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzlePermissionRoleRepository } from './infrastructure/drizzle/iam-drizzle-permission-role.repository.js';
export { iamPermissionRoleTable } from './infrastructure/drizzle/iam-drizzle-permission-role.schema.js';

// 3 - import services
import { IamCreatePermissionRoleService } from './application/create/iam-create-permission-role.service.js';
import { IamCreatePermissionsRolesService } from './application/create/iam-create-permissions-roles.service.js';
import { IamDeletePermissionRoleByIdService } from './application/delete/iam-delete-permission-role-by-id.service.js';
import { IamDeletePermissionsRolesService } from './application/delete/iam-delete-permissions-roles.service.js';
import { IamFindPermissionRoleByIdService } from './application/find/iam-find-permission-role-by-id.service.js';
import { IamFindPermissionRoleService } from './application/find/iam-find-permission-role.service.js';
import { IamGetPermissionsRolesService } from './application/get/iam-get-permissions-roles.service.js';
import { IamPaginatePermissionsRolesService } from './application/paginate/iam-paginate-permissions-roles.service.js';
import { IamUpdatePermissionRoleByIdService } from './application/update/iam-update-permission-role-by-id.service.js';
import { IamUpdatePermissionsRolesService } from './application/update/iam-update-permissions-roles.service.js';

// 4 - import handlers
import { IamCreatePermissionRoleHandler } from './application/create/iam-create-permission-role.handler.js';
import { IamCreatePermissionsRolesHandler } from './application/create/iam-create-permissions-roles.handler.js';
import { IamDeletePermissionRoleByIdHandler } from './application/delete/iam-delete-permission-role-by-id.handler.js';
import { IamDeletePermissionsRolesHandler } from './application/delete/iam-delete-permissions-roles.handler.js';
import { IamFindPermissionRoleByIdHandler } from './application/find/iam-find-permission-role-by-id.handler.js';
import { IamFindPermissionRoleHandler } from './application/find/iam-find-permission-role.handler.js';
import { IamGetPermissionsRolesHandler } from './application/get/iam-get-permissions-roles.handler.js';
import { IamPaginatePermissionsRolesHandler } from './application/paginate/iam-paginate-permissions-roles.handler.js';
import { IamUpdatePermissionRoleByIdHandler } from './application/update/iam-update-permission-role-by-id.handler.js';
import { IamUpdatePermissionsRolesHandler } from './application/update/iam-update-permissions-roles.handler.js';

// 5 - export services
export {
  IamCreatePermissionRoleService,
  IamCreatePermissionsRolesService,
  IamDeletePermissionRoleByIdService,
  IamDeletePermissionsRolesService,
  IamFindPermissionRoleByIdService,
  IamFindPermissionRoleService,
  IamGetPermissionsRolesService,
  IamPaginatePermissionsRolesService,
  IamUpdatePermissionRoleByIdService,
  IamUpdatePermissionsRolesService,
};

// 6 - export handlers
export {
  IamCreatePermissionRoleHandler,
  IamCreatePermissionsRolesHandler,
  IamDeletePermissionRoleByIdHandler,
  IamDeletePermissionsRolesHandler,
  IamFindPermissionRoleByIdHandler,
  IamFindPermissionRoleHandler,
  IamGetPermissionsRolesHandler,
  IamPaginatePermissionsRolesHandler,
  IamUpdatePermissionRoleByIdHandler,
  IamUpdatePermissionsRolesHandler,
};

export const IamPermissionRoleHandlers = [
  IamCreatePermissionRoleHandler,
  IamCreatePermissionsRolesHandler,
  IamPaginatePermissionsRolesHandler,
  IamGetPermissionsRolesHandler,
  IamFindPermissionRoleByIdHandler,
  IamFindPermissionRoleHandler,
  IamUpdatePermissionRoleByIdHandler,
  IamUpdatePermissionsRolesHandler,
  IamDeletePermissionRoleByIdHandler,
  IamDeletePermissionsRolesHandler,
];

export const IamPermissionRoleServices = [
  IamCreatePermissionRoleService,
  IamCreatePermissionsRolesService,
  IamPaginatePermissionsRolesService,
  IamGetPermissionsRolesService,
  IamFindPermissionRoleService,
  IamFindPermissionRoleByIdService,
  IamUpdatePermissionRoleByIdService,
  IamUpdatePermissionsRolesService,
  IamDeletePermissionRoleByIdService,
  IamDeletePermissionsRolesService,
];
