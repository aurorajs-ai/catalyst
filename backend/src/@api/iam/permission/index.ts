/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
// 1 - export DTOs
export { IamCreatePermissionDto } from './dto/iam-create-permission.dto.js';
export { IamPermissionDto } from './dto/iam-permission.dto.js';
export { IamUpdatePermissionByIdDto } from './dto/iam-update-permission-by-id.dto.js';
export { IamUpdatePermissionsDto } from './dto/iam-update-permissions.dto.js';

// 2 - export controllers
export {
  IamCreatePermissionController,
  IamCreatePermissionsController,
  IamDeletePermissionByIdController,
  IamDeletePermissionsController,
  IamFindPermissionByIdController,
  IamFindPermissionController,
  IamGetPermissionsController,
  IamPaginatePermissionsController,
  IamUpdatePermissionByIdController,
  IamUpdatePermissionsController,
};

// 3 - export resolvers
export {
  IamCreatePermissionResolver,
  IamCreatePermissionsResolver,
  IamDeletePermissionByIdResolver,
  IamDeletePermissionsResolver,
  IamFindPermissionByIdResolver,
  IamFindPermissionResolver,
  IamGetPermissionsResolver,
  IamPaginatePermissionsResolver,
  IamUpdatePermissionByIdResolver,
  IamUpdatePermissionsResolver,
};

// 4 - import controllers
import { IamCreatePermissionController } from './controllers/iam-create-permission.controller.js';
import { IamCreatePermissionsController } from './controllers/iam-create-permissions.controller.js';
import { IamDeletePermissionByIdController } from './controllers/iam-delete-permission-by-id.controller.js';
import { IamDeletePermissionsController } from './controllers/iam-delete-permissions.controller.js';
import { IamFindPermissionByIdController } from './controllers/iam-find-permission-by-id.controller.js';
import { IamFindPermissionController } from './controllers/iam-find-permission.controller.js';
import { IamGetPermissionsController } from './controllers/iam-get-permissions.controller.js';
import { IamPaginatePermissionsController } from './controllers/iam-paginate-permissions.controller.js';
import { IamUpdatePermissionByIdController } from './controllers/iam-update-permission-by-id.controller.js';
import { IamUpdatePermissionsController } from './controllers/iam-update-permissions.controller.js';

// 5 - import resolvers
import { IamCreatePermissionResolver } from './resolvers/iam-create-permission.resolver.js';
import { IamCreatePermissionsResolver } from './resolvers/iam-create-permissions.resolver.js';
import { IamDeletePermissionByIdResolver } from './resolvers/iam-delete-permission-by-id.resolver.js';
import { IamDeletePermissionsResolver } from './resolvers/iam-delete-permissions.resolver.js';
import { IamFindPermissionByIdResolver } from './resolvers/iam-find-permission-by-id.resolver.js';
import { IamFindPermissionResolver } from './resolvers/iam-find-permission.resolver.js';
import { IamGetPermissionsResolver } from './resolvers/iam-get-permissions.resolver.js';
import { IamPaginatePermissionsResolver } from './resolvers/iam-paginate-permissions.resolver.js';
import { IamUpdatePermissionByIdResolver } from './resolvers/iam-update-permission-by-id.resolver.js';
import { IamUpdatePermissionsResolver } from './resolvers/iam-update-permissions.resolver.js';

export const IamPermissionApiControllers = [
  IamCreatePermissionController,
  IamCreatePermissionsController,
  IamPaginatePermissionsController,
  IamGetPermissionsController,
  IamFindPermissionByIdController,
  IamFindPermissionController,
  IamUpdatePermissionByIdController,
  IamUpdatePermissionsController,
  IamDeletePermissionByIdController,
  IamDeletePermissionsController,
];

export const IamPermissionApiResolvers = [
  IamCreatePermissionResolver,
  IamCreatePermissionsResolver,
  IamPaginatePermissionsResolver,
  IamGetPermissionsResolver,
  IamFindPermissionByIdResolver,
  IamFindPermissionResolver,
  IamUpdatePermissionByIdResolver,
  IamUpdatePermissionsResolver,
  IamDeletePermissionByIdResolver,
  IamDeletePermissionsResolver,
];
