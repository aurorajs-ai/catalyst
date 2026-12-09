/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission-role.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzlePermissionRoleRepository } from './infrastructure/drizzle/iam-drizzle-permission-role.repository.js';
export { iamPermissionRoleTable } from './infrastructure/drizzle/iam-drizzle-permission-role.schema.js';

// 3 - import services
import { IamCreatePermissionsRolesService } from './application/create/iam-create-permissions-roles.service.js';
import { IamDeletePermissionsRolesService } from './application/delete/iam-delete-permissions-roles.service.js';
import { IamGetPermissionsRolesService } from './application/get/iam-get-permissions-roles.service.js';

// 4 - import handlers
import { IamCreatePermissionsRolesHandler } from './application/create/iam-create-permissions-roles.handler.js';
import { IamDeletePermissionsRolesHandler } from './application/delete/iam-delete-permissions-roles.handler.js';
import { IamGetPermissionsRolesHandler } from './application/get/iam-get-permissions-roles.handler.js';

// 5 - export services
export {
  IamCreatePermissionsRolesService,
  IamDeletePermissionsRolesService,
  IamGetPermissionsRolesService,
};

// 6 - export handlers
export {
  IamCreatePermissionsRolesHandler,
  IamDeletePermissionsRolesHandler,
  IamGetPermissionsRolesHandler,
};

export const IamPermissionRoleHandlers = [
  IamCreatePermissionsRolesHandler,
  IamGetPermissionsRolesHandler,
  IamDeletePermissionsRolesHandler,
];

export const IamPermissionRoleServices = [
  IamCreatePermissionsRolesService,
  IamGetPermissionsRolesService,
  IamDeletePermissionsRolesService,
];
