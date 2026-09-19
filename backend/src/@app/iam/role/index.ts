/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleRoleRepository } from './infrastructure/drizzle/iam-drizzle-role.repository.js';
export { iamRoleTable } from './infrastructure/drizzle/iam-drizzle-role.schema.js';

// 3 - import services
import { IamCreateRoleService } from './application/create/iam-create-role.service.js';
import { IamCreateRolesService } from './application/create/iam-create-roles.service.js';
import { IamDeleteRoleByIdService } from './application/delete/iam-delete-role-by-id.service.js';
import { IamDeleteRolesService } from './application/delete/iam-delete-roles.service.js';
import { IamFindRoleByIdService } from './application/find/iam-find-role-by-id.service.js';
import { IamFindRoleService } from './application/find/iam-find-role.service.js';
import { IamGetRolesService } from './application/get/iam-get-roles.service.js';
import { IamPaginateRolesService } from './application/paginate/iam-paginate-roles.service.js';
import { IamUpdateRoleByIdService } from './application/update/iam-update-role-by-id.service.js';
import { IamUpdateRolesService } from './application/update/iam-update-roles.service.js';

// 4 - import handlers
import { IamCreateRoleHandler } from './application/create/iam-create-role.handler.js';
import { IamCreateRolesHandler } from './application/create/iam-create-roles.handler.js';
import { IamDeleteRoleByIdHandler } from './application/delete/iam-delete-role-by-id.handler.js';
import { IamDeleteRolesHandler } from './application/delete/iam-delete-roles.handler.js';
import { IamFindRoleByIdHandler } from './application/find/iam-find-role-by-id.handler.js';
import { IamFindRoleHandler } from './application/find/iam-find-role.handler.js';
import { IamGetRolesHandler } from './application/get/iam-get-roles.handler.js';
import { IamInheritPermissionsRoleRoleHandler } from './application/inherit-permissions-role/iam-inherit-permissions-role-role.handler.js';
import { IamPaginateRolesHandler } from './application/paginate/iam-paginate-roles.handler.js';
import { IamUpdateRoleByIdHandler } from './application/update/iam-update-role-by-id.handler.js';
import { IamUpdateRolesHandler } from './application/update/iam-update-roles.handler.js';

// 5 - export services
export {
  IamCreateRoleService,
  IamCreateRolesService,
  IamDeleteRoleByIdService,
  IamDeleteRolesService,
  IamFindRoleByIdService,
  IamFindRoleService,
  IamGetRolesService,
  IamPaginateRolesService,
  IamUpdateRoleByIdService,
  IamUpdateRolesService,
};

// 6 - export handlers
export {
  IamCreateRoleHandler,
  IamCreateRolesHandler,
  IamDeleteRoleByIdHandler,
  IamDeleteRolesHandler,
  IamFindRoleByIdHandler,
  IamFindRoleHandler,
  IamGetRolesHandler,
  IamInheritPermissionsRoleRoleHandler,
  IamPaginateRolesHandler,
  IamUpdateRoleByIdHandler,
  IamUpdateRolesHandler,
};

export const IamRoleHandlers = [
  IamCreateRoleHandler,
  IamCreateRolesHandler,
  IamPaginateRolesHandler,
  IamGetRolesHandler,
  IamFindRoleByIdHandler,
  IamFindRoleHandler,
  IamUpdateRoleByIdHandler,
  IamUpdateRolesHandler,
  IamDeleteRoleByIdHandler,
  IamDeleteRolesHandler,
  IamInheritPermissionsRoleRoleHandler,
];

export const IamRoleServices = [
  IamCreateRoleService,
  IamCreateRolesService,
  IamPaginateRolesService,
  IamGetRolesService,
  IamFindRoleService,
  IamFindRoleByIdService,
  IamUpdateRoleByIdService,
  IamUpdateRolesService,
  IamDeleteRoleByIdService,
  IamDeleteRolesService,
];
