/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
// 1 - export DTOs
export { IamCreateRoleAccountDto } from './dto/iam-create-role-account.dto.js';
export { IamRoleAccountDto } from './dto/iam-role-account.dto.js';
export { IamUpdateRoleAccountByIdDto } from './dto/iam-update-role-account-by-id.dto.js';
export { IamUpdateRolesAccountsDto } from './dto/iam-update-roles-accounts.dto.js';

// 2 - export controllers
export {
  IamCreateRoleAccountController,
  IamCreateRolesAccountsController,
  IamDeleteRoleAccountByIdController,
  IamDeleteRolesAccountsController,
  IamFindRoleAccountByIdController,
  IamFindRoleAccountController,
  IamGetRolesAccountsController,
  IamPaginateRolesAccountsController,
  IamUpdateRoleAccountByIdController,
  IamUpdateRolesAccountsController,
};

// 3 - export resolvers
export {
  IamCreateRoleAccountResolver,
  IamCreateRolesAccountsResolver,
  IamDeleteRoleAccountByIdResolver,
  IamDeleteRolesAccountsResolver,
  IamFindRoleAccountByIdResolver,
  IamFindRoleAccountResolver,
  IamGetRolesAccountsResolver,
  IamPaginateRolesAccountsResolver,
  IamUpdateRoleAccountByIdResolver,
  IamUpdateRolesAccountsResolver,
};

// 4 - import controllers
import { IamCreateRoleAccountController } from './controllers/iam-create-role-account.controller.js';
import { IamCreateRolesAccountsController } from './controllers/iam-create-roles-accounts.controller.js';
import { IamDeleteRoleAccountByIdController } from './controllers/iam-delete-role-account-by-id.controller.js';
import { IamDeleteRolesAccountsController } from './controllers/iam-delete-roles-accounts.controller.js';
import { IamFindRoleAccountByIdController } from './controllers/iam-find-role-account-by-id.controller.js';
import { IamFindRoleAccountController } from './controllers/iam-find-role-account.controller.js';
import { IamGetRolesAccountsController } from './controllers/iam-get-roles-accounts.controller.js';
import { IamPaginateRolesAccountsController } from './controllers/iam-paginate-roles-accounts.controller.js';
import { IamUpdateRoleAccountByIdController } from './controllers/iam-update-role-account-by-id.controller.js';
import { IamUpdateRolesAccountsController } from './controllers/iam-update-roles-accounts.controller.js';

// 5 - import resolvers
import { IamCreateRoleAccountResolver } from './resolvers/iam-create-role-account.resolver.js';
import { IamCreateRolesAccountsResolver } from './resolvers/iam-create-roles-accounts.resolver.js';
import { IamDeleteRoleAccountByIdResolver } from './resolvers/iam-delete-role-account-by-id.resolver.js';
import { IamDeleteRolesAccountsResolver } from './resolvers/iam-delete-roles-accounts.resolver.js';
import { IamFindRoleAccountByIdResolver } from './resolvers/iam-find-role-account-by-id.resolver.js';
import { IamFindRoleAccountResolver } from './resolvers/iam-find-role-account.resolver.js';
import { IamGetRolesAccountsResolver } from './resolvers/iam-get-roles-accounts.resolver.js';
import { IamPaginateRolesAccountsResolver } from './resolvers/iam-paginate-roles-accounts.resolver.js';
import { IamUpdateRoleAccountByIdResolver } from './resolvers/iam-update-role-account-by-id.resolver.js';
import { IamUpdateRolesAccountsResolver } from './resolvers/iam-update-roles-accounts.resolver.js';

export const IamRoleAccountApiControllers = [
  IamCreateRoleAccountController,
  IamCreateRolesAccountsController,
  IamPaginateRolesAccountsController,
  IamGetRolesAccountsController,
  IamFindRoleAccountByIdController,
  IamFindRoleAccountController,
  IamUpdateRoleAccountByIdController,
  IamUpdateRolesAccountsController,
  IamDeleteRoleAccountByIdController,
  IamDeleteRolesAccountsController,
];

export const IamRoleAccountApiResolvers = [
  IamCreateRoleAccountResolver,
  IamCreateRolesAccountsResolver,
  IamPaginateRolesAccountsResolver,
  IamGetRolesAccountsResolver,
  IamFindRoleAccountByIdResolver,
  IamFindRoleAccountResolver,
  IamUpdateRoleAccountByIdResolver,
  IamUpdateRolesAccountsResolver,
  IamDeleteRoleAccountByIdResolver,
  IamDeleteRolesAccountsResolver,
];
