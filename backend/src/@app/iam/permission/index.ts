/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzlePermissionRepository } from './infrastructure/drizzle/iam-drizzle-permission.repository.js';
export { iamPermissionTable } from './infrastructure/drizzle/iam-drizzle-permission.schema.js';

// 3 - import services
import { IamCreatePermissionService } from './application/create/iam-create-permission.service.js';
import { IamCreatePermissionsService } from './application/create/iam-create-permissions.service.js';
import { IamDeletePermissionByIdService } from './application/delete/iam-delete-permission-by-id.service.js';
import { IamDeletePermissionsService } from './application/delete/iam-delete-permissions.service.js';
import { IamFindPermissionByIdService } from './application/find/iam-find-permission-by-id.service.js';
import { IamFindPermissionService } from './application/find/iam-find-permission.service.js';
import { IamGetPermissionsService } from './application/get/iam-get-permissions.service.js';
import { IamPaginatePermissionsService } from './application/paginate/iam-paginate-permissions.service.js';
import { IamUpdatePermissionByIdService } from './application/update/iam-update-permission-by-id.service.js';
import { IamUpdatePermissionsService } from './application/update/iam-update-permissions.service.js';

// 4 - import handlers
import { IamCreatePermissionHandler } from './application/create/iam-create-permission.handler.js';
import { IamCreatePermissionsHandler } from './application/create/iam-create-permissions.handler.js';
import { IamDeletePermissionByIdHandler } from './application/delete/iam-delete-permission-by-id.handler.js';
import { IamDeletePermissionsHandler } from './application/delete/iam-delete-permissions.handler.js';
import { IamFindPermissionByIdHandler } from './application/find/iam-find-permission-by-id.handler.js';
import { IamFindPermissionHandler } from './application/find/iam-find-permission.handler.js';
import { IamGetPermissionsWithoutRoleHandler } from './application/get-permissions-without-role/iam-get-permissions-without-role.handler.js';
import { IamGetPermissionsHandler } from './application/get/iam-get-permissions.handler.js';
import { IamPaginatePermissionsHandler } from './application/paginate/iam-paginate-permissions.handler.js';
import { IamUpdatePermissionByIdHandler } from './application/update/iam-update-permission-by-id.handler.js';
import { IamUpdatePermissionsHandler } from './application/update/iam-update-permissions.handler.js';

// 5 - export services
export {
  IamCreatePermissionService,
  IamCreatePermissionsService,
  IamDeletePermissionByIdService,
  IamDeletePermissionsService,
  IamFindPermissionByIdService,
  IamFindPermissionService,
  IamGetPermissionsService,
  IamPaginatePermissionsService,
  IamUpdatePermissionByIdService,
  IamUpdatePermissionsService,
};

// 6 - export handlers
export {
  IamCreatePermissionHandler,
  IamCreatePermissionsHandler,
  IamDeletePermissionByIdHandler,
  IamDeletePermissionsHandler,
  IamFindPermissionByIdHandler,
  IamFindPermissionHandler,
  IamGetPermissionsHandler,
  IamGetPermissionsWithoutRoleHandler,
  IamPaginatePermissionsHandler,
  IamUpdatePermissionByIdHandler,
  IamUpdatePermissionsHandler,
};

export const IamPermissionHandlers = [
  IamCreatePermissionHandler,
  IamCreatePermissionsHandler,
  IamPaginatePermissionsHandler,
  IamGetPermissionsHandler,
  IamGetPermissionsWithoutRoleHandler,
  IamFindPermissionByIdHandler,
  IamFindPermissionHandler,
  IamUpdatePermissionByIdHandler,
  IamUpdatePermissionsHandler,
  IamDeletePermissionByIdHandler,
  IamDeletePermissionsHandler,
];

export const IamPermissionServices = [
  IamCreatePermissionService,
  IamCreatePermissionsService,
  IamPaginatePermissionsService,
  IamGetPermissionsService,
  IamFindPermissionService,
  IamFindPermissionByIdService,
  IamUpdatePermissionByIdService,
  IamUpdatePermissionsService,
  IamDeletePermissionByIdService,
  IamDeletePermissionsService,
];
