/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
// 1 - export DTOs
export { IamPermissionDto } from './dto/iam-permission.dto.js';
export { IamUpdatePermissionByIdDto } from './dto/iam-update-permission-by-id.dto.js';
export { IamUpdatePermissionsDto } from './dto/iam-update-permissions.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  IamCreatePermissionResolver,
  IamDeletePermissionByIdResolver,
  IamFindPermissionByIdResolver,
  IamPaginatePermissionsResolver,
  IamUpdatePermissionByIdResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { IamCreatePermissionResolver } from './resolvers/iam-create-permission.resolver.js';
import { IamDeletePermissionByIdResolver } from './resolvers/iam-delete-permission-by-id.resolver.js';
import { IamFindPermissionByIdResolver } from './resolvers/iam-find-permission-by-id.resolver.js';
import { IamPaginatePermissionsResolver } from './resolvers/iam-paginate-permissions.resolver.js';
import { IamUpdatePermissionByIdResolver } from './resolvers/iam-update-permission-by-id.resolver.js';

export const IamPermissionApiControllers = [];

export const IamPermissionApiResolvers = [
  IamCreatePermissionResolver,
  IamPaginatePermissionsResolver,
  IamFindPermissionByIdResolver,
  IamUpdatePermissionByIdResolver,
  IamDeletePermissionByIdResolver,
];
