/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
// 1 - export DTOs
export { IamCreateRoleDto } from './dto/iam-create-role.dto.js';
export { IamRoleDto } from './dto/iam-role.dto.js';
export { IamUpdateRoleByIdDto } from './dto/iam-update-role-by-id.dto.js';
export { IamUpdateRolesDto } from './dto/iam-update-roles.dto.js';

// 2 - export controllers
export {
  IamCreateRoleController,
  IamCreateRolesController,
  IamDeleteRoleByIdController,
  IamDeleteRolesController,
  IamFindRoleByIdController,
  IamFindRoleController,
  IamGetRolesController,
  IamInheritPermissionsRoleRoleController,
  IamPaginateRolesController,
  IamUpdateRoleByIdController,
  IamUpdateRolesController,
};

// 3 - export resolvers
export {
  IamCreateRoleResolver,
  IamCreateRolesResolver,
  IamDeleteRoleByIdResolver,
  IamDeleteRolesResolver,
  IamFindRoleByIdResolver,
  IamFindRoleResolver,
  IamGetRolesResolver,
  IamInheritPermissionsRoleRoleResolver,
  IamPaginateRolesResolver,
  IamUpdateRoleByIdResolver,
  IamUpdateRolesResolver,
};

// 4 - import controllers
import { IamCreateRoleController } from './controllers/iam-create-role.controller.js';
import { IamCreateRolesController } from './controllers/iam-create-roles.controller.js';
import { IamDeleteRoleByIdController } from './controllers/iam-delete-role-by-id.controller.js';
import { IamDeleteRolesController } from './controllers/iam-delete-roles.controller.js';
import { IamFindRoleByIdController } from './controllers/iam-find-role-by-id.controller.js';
import { IamFindRoleController } from './controllers/iam-find-role.controller.js';
import { IamGetRolesController } from './controllers/iam-get-roles.controller.js';
import { IamInheritPermissionsRoleRoleController } from './controllers/iam-inherit-permissions-role-role.controller.js';
import { IamPaginateRolesController } from './controllers/iam-paginate-roles.controller.js';
import { IamUpdateRoleByIdController } from './controllers/iam-update-role-by-id.controller.js';
import { IamUpdateRolesController } from './controllers/iam-update-roles.controller.js';

// 5 - import resolvers
import { IamCreateRoleResolver } from './resolvers/iam-create-role.resolver.js';
import { IamCreateRolesResolver } from './resolvers/iam-create-roles.resolver.js';
import { IamDeleteRoleByIdResolver } from './resolvers/iam-delete-role-by-id.resolver.js';
import { IamDeleteRolesResolver } from './resolvers/iam-delete-roles.resolver.js';
import { IamFindRoleByIdResolver } from './resolvers/iam-find-role-by-id.resolver.js';
import { IamFindRoleResolver } from './resolvers/iam-find-role.resolver.js';
import { IamGetRolesResolver } from './resolvers/iam-get-roles.resolver.js';
import { IamInheritPermissionsRoleRoleResolver } from './resolvers/iam-inherit-permissions-role-role.resolver.js';
import { IamPaginateRolesResolver } from './resolvers/iam-paginate-roles.resolver.js';
import { IamUpdateRoleByIdResolver } from './resolvers/iam-update-role-by-id.resolver.js';
import { IamUpdateRolesResolver } from './resolvers/iam-update-roles.resolver.js';

export const IamRoleApiControllers = [
  IamCreateRoleController,
  IamCreateRolesController,
  IamPaginateRolesController,
  IamGetRolesController,
  IamFindRoleByIdController,
  IamFindRoleController,
  IamUpdateRoleByIdController,
  IamUpdateRolesController,
  IamDeleteRoleByIdController,
  IamDeleteRolesController,
  IamInheritPermissionsRoleRoleController,
];

export const IamRoleApiResolvers = [
  IamCreateRoleResolver,
  IamCreateRolesResolver,
  IamPaginateRolesResolver,
  IamGetRolesResolver,
  IamFindRoleByIdResolver,
  IamFindRoleResolver,
  IamUpdateRoleByIdResolver,
  IamUpdateRolesResolver,
  IamDeleteRoleByIdResolver,
  IamDeleteRolesResolver,
  IamInheritPermissionsRoleRoleResolver,
];
