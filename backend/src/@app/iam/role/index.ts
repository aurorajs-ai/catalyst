/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleRoleRepository } from './infrastructure/drizzle/iam-drizzle-role.repository.js';
export { iamRoleTable } from './infrastructure/drizzle/iam-drizzle-role.schema.js';

// 3 - import services
import { IamCreateRoleService } from './application/create/iam-create-role.service.js';
import { IamDeleteRoleByIdService } from './application/delete/iam-delete-role-by-id.service.js';
import { IamFindRoleByIdService } from './application/find/iam-find-role-by-id.service.js';
import { IamFindRoleService } from './application/find/iam-find-role.service.js';
import { IamGetRolesService } from './application/get/iam-get-roles.service.js';
import { IamPaginateRolesService } from './application/paginate/iam-paginate-roles.service.js';
import { IamUpdateRoleByIdService } from './application/update/iam-update-role-by-id.service.js';

// 4 - import handlers
import { IamCreateRoleHandler } from './application/create/iam-create-role.handler.js';
import { IamDeleteRoleByIdHandler } from './application/delete/iam-delete-role-by-id.handler.js';
import { IamFindRoleByIdHandler } from './application/find/iam-find-role-by-id.handler.js';
import { IamFindRoleHandler } from './application/find/iam-find-role.handler.js';
import { IamGetRolesHandler } from './application/get/iam-get-roles.handler.js';
import { IamPaginateRolesHandler } from './application/paginate/iam-paginate-roles.handler.js';
import { IamUpdateRoleByIdHandler } from './application/update/iam-update-role-by-id.handler.js';

// 5 - export services
export {
  IamCreateRoleService,
  IamDeleteRoleByIdService,
  IamFindRoleByIdService,
  IamFindRoleService,
  IamGetRolesService,
  IamPaginateRolesService,
  IamUpdateRoleByIdService,
};

// 6 - export handlers
export {
  IamCreateRoleHandler,
  IamDeleteRoleByIdHandler,
  IamFindRoleByIdHandler,
  IamFindRoleHandler,
  IamGetRolesHandler,
  IamPaginateRolesHandler,
  IamUpdateRoleByIdHandler,
};

export const IamRoleHandlers = [
  IamCreateRoleHandler,
  IamPaginateRolesHandler,
  IamGetRolesHandler,
  IamFindRoleByIdHandler,
  IamFindRoleHandler,
  IamUpdateRoleByIdHandler,
  IamDeleteRoleByIdHandler,
];

export const IamRoleServices = [
  IamCreateRoleService,
  IamPaginateRolesService,
  IamGetRolesService,
  IamFindRoleService,
  IamFindRoleByIdService,
  IamUpdateRoleByIdService,
  IamDeleteRoleByIdService,
];
