/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
// 1 - export DTOs
export { IamCreatePermissionRoleDto } from './dto/iam-create-permission-role.dto.js';
export { IamPermissionRoleDto } from './dto/iam-permission-role.dto.js';
export { IamUpdatePermissionRoleByIdDto } from './dto/iam-update-permission-role-by-id.dto.js';
export { IamUpdatePermissionsRolesDto } from './dto/iam-update-permissions-roles.dto.js';

// 2 - export controllers
export {
  IamCreatePermissionRoleController,
  IamCreatePermissionsRolesController,
  IamDeletePermissionRoleByIdController,
  IamDeletePermissionsRolesController,
  IamFindPermissionRoleByIdController,
  IamFindPermissionRoleController,
  IamGetPermissionsRolesController,
  IamPaginatePermissionsRolesController,
  IamUpdatePermissionRoleByIdController,
  IamUpdatePermissionsRolesController,
};

// 3 - export resolvers
export {
  IamCreatePermissionRoleResolver,
  IamCreatePermissionsRolesResolver,
  IamDeletePermissionRoleByIdResolver,
  IamDeletePermissionsRolesResolver,
  IamFindPermissionRoleByIdResolver,
  IamFindPermissionRoleResolver,
  IamGetPermissionsRolesResolver,
  IamPaginatePermissionsRolesResolver,
  IamUpdatePermissionRoleByIdResolver,
  IamUpdatePermissionsRolesResolver,
};

// 4 - import controllers
import { IamCreatePermissionRoleController } from './controllers/iam-create-permission-role.controller.js';
import { IamCreatePermissionsRolesController } from './controllers/iam-create-permissions-roles.controller.js';
import { IamDeletePermissionRoleByIdController } from './controllers/iam-delete-permission-role-by-id.controller.js';
import { IamDeletePermissionsRolesController } from './controllers/iam-delete-permissions-roles.controller.js';
import { IamFindPermissionRoleByIdController } from './controllers/iam-find-permission-role-by-id.controller.js';
import { IamFindPermissionRoleController } from './controllers/iam-find-permission-role.controller.js';
import { IamGetPermissionsRolesController } from './controllers/iam-get-permissions-roles.controller.js';
import { IamPaginatePermissionsRolesController } from './controllers/iam-paginate-permissions-roles.controller.js';
import { IamUpdatePermissionRoleByIdController } from './controllers/iam-update-permission-role-by-id.controller.js';
import { IamUpdatePermissionsRolesController } from './controllers/iam-update-permissions-roles.controller.js';

// 5 - import resolvers
import { IamCreatePermissionRoleResolver } from './resolvers/iam-create-permission-role.resolver.js';
import { IamCreatePermissionsRolesResolver } from './resolvers/iam-create-permissions-roles.resolver.js';
import { IamDeletePermissionRoleByIdResolver } from './resolvers/iam-delete-permission-role-by-id.resolver.js';
import { IamDeletePermissionsRolesResolver } from './resolvers/iam-delete-permissions-roles.resolver.js';
import { IamFindPermissionRoleByIdResolver } from './resolvers/iam-find-permission-role-by-id.resolver.js';
import { IamFindPermissionRoleResolver } from './resolvers/iam-find-permission-role.resolver.js';
import { IamGetPermissionsRolesResolver } from './resolvers/iam-get-permissions-roles.resolver.js';
import { IamPaginatePermissionsRolesResolver } from './resolvers/iam-paginate-permissions-roles.resolver.js';
import { IamUpdatePermissionRoleByIdResolver } from './resolvers/iam-update-permission-role-by-id.resolver.js';
import { IamUpdatePermissionsRolesResolver } from './resolvers/iam-update-permissions-roles.resolver.js';

export const IamPermissionRoleApiControllers = [
  IamCreatePermissionRoleController,
  IamCreatePermissionsRolesController,
  IamPaginatePermissionsRolesController,
  IamGetPermissionsRolesController,
  IamFindPermissionRoleByIdController,
  IamFindPermissionRoleController,
  IamUpdatePermissionRoleByIdController,
  IamUpdatePermissionsRolesController,
  IamDeletePermissionRoleByIdController,
  IamDeletePermissionsRolesController,
];

export const IamPermissionRoleApiResolvers = [
  IamCreatePermissionRoleResolver,
  IamCreatePermissionsRolesResolver,
  IamPaginatePermissionsRolesResolver,
  IamGetPermissionsRolesResolver,
  IamFindPermissionRoleByIdResolver,
  IamFindPermissionRoleResolver,
  IamUpdatePermissionRoleByIdResolver,
  IamUpdatePermissionsRolesResolver,
  IamDeletePermissionRoleByIdResolver,
  IamDeletePermissionsRolesResolver,
];
