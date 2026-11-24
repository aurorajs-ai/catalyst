/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
// 1 - export DTOs
export { IamRoleDto } from './dto/iam-role.dto.js';
export { IamUpdateRoleByIdDto } from './dto/iam-update-role-by-id.dto.js';
export { IamUpdateRolesDto } from './dto/iam-update-roles.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  IamCreateRoleResolver,
  IamDeleteRoleByIdResolver,
  IamFindRoleByIdResolver,
  IamPaginateRolesResolver,
  IamUpdateRoleByIdResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { IamCreateRoleResolver } from './resolvers/iam-create-role.resolver.js';
import { IamDeleteRoleByIdResolver } from './resolvers/iam-delete-role-by-id.resolver.js';
import { IamFindRoleByIdResolver } from './resolvers/iam-find-role-by-id.resolver.js';
import { IamPaginateRolesResolver } from './resolvers/iam-paginate-roles.resolver.js';
import { IamUpdateRoleByIdResolver } from './resolvers/iam-update-role-by-id.resolver.js';

export const IamRoleApiControllers = [];

export const IamRoleApiResolvers = [
  IamCreateRoleResolver,
  IamPaginateRolesResolver,
  IamFindRoleByIdResolver,
  IamUpdateRoleByIdResolver,
  IamDeleteRoleByIdResolver,
];
