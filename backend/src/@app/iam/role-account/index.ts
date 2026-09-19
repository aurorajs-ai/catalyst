/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleRoleAccountRepository } from './infrastructure/drizzle/iam-drizzle-role-account.repository.js';
export { iamRoleAccountTable } from './infrastructure/drizzle/iam-drizzle-role-account.schema.js';

// 3 - import services
import { IamCreateRoleAccountService } from './application/create/iam-create-role-account.service.js';
import { IamCreateRolesAccountsService } from './application/create/iam-create-roles-accounts.service.js';
import { IamDeleteRoleAccountByIdService } from './application/delete/iam-delete-role-account-by-id.service.js';
import { IamDeleteRolesAccountsService } from './application/delete/iam-delete-roles-accounts.service.js';
import { IamFindRoleAccountByIdService } from './application/find/iam-find-role-account-by-id.service.js';
import { IamFindRoleAccountService } from './application/find/iam-find-role-account.service.js';
import { IamGetRolesAccountsService } from './application/get/iam-get-roles-accounts.service.js';
import { IamPaginateRolesAccountsService } from './application/paginate/iam-paginate-roles-accounts.service.js';
import { IamUpdateRoleAccountByIdService } from './application/update/iam-update-role-account-by-id.service.js';
import { IamUpdateRolesAccountsService } from './application/update/iam-update-roles-accounts.service.js';

// 4 - import handlers
import { IamCreateRoleAccountHandler } from './application/create/iam-create-role-account.handler.js';
import { IamCreateRolesAccountsHandler } from './application/create/iam-create-roles-accounts.handler.js';
import { IamDeleteRoleAccountByIdHandler } from './application/delete/iam-delete-role-account-by-id.handler.js';
import { IamDeleteRolesAccountsHandler } from './application/delete/iam-delete-roles-accounts.handler.js';
import { IamFindRoleAccountByIdHandler } from './application/find/iam-find-role-account-by-id.handler.js';
import { IamFindRoleAccountHandler } from './application/find/iam-find-role-account.handler.js';
import { IamGetRolesAccountsHandler } from './application/get/iam-get-roles-accounts.handler.js';
import { IamPaginateRolesAccountsHandler } from './application/paginate/iam-paginate-roles-accounts.handler.js';
import { IamUpdateRoleAccountByIdHandler } from './application/update/iam-update-role-account-by-id.handler.js';
import { IamUpdateRolesAccountsHandler } from './application/update/iam-update-roles-accounts.handler.js';

// 5 - export services
export {
  IamCreateRoleAccountService,
  IamCreateRolesAccountsService,
  IamDeleteRoleAccountByIdService,
  IamDeleteRolesAccountsService,
  IamFindRoleAccountByIdService,
  IamFindRoleAccountService,
  IamGetRolesAccountsService,
  IamPaginateRolesAccountsService,
  IamUpdateRoleAccountByIdService,
  IamUpdateRolesAccountsService,
};

// 6 - export handlers
export {
  IamCreateRoleAccountHandler,
  IamCreateRolesAccountsHandler,
  IamDeleteRoleAccountByIdHandler,
  IamDeleteRolesAccountsHandler,
  IamFindRoleAccountByIdHandler,
  IamFindRoleAccountHandler,
  IamGetRolesAccountsHandler,
  IamPaginateRolesAccountsHandler,
  IamUpdateRoleAccountByIdHandler,
  IamUpdateRolesAccountsHandler,
};

export const IamRoleAccountHandlers = [
  IamCreateRoleAccountHandler,
  IamCreateRolesAccountsHandler,
  IamPaginateRolesAccountsHandler,
  IamGetRolesAccountsHandler,
  IamFindRoleAccountByIdHandler,
  IamFindRoleAccountHandler,
  IamUpdateRoleAccountByIdHandler,
  IamUpdateRolesAccountsHandler,
  IamDeleteRoleAccountByIdHandler,
  IamDeleteRolesAccountsHandler,
];

export const IamRoleAccountServices = [
  IamCreateRoleAccountService,
  IamCreateRolesAccountsService,
  IamPaginateRolesAccountsService,
  IamGetRolesAccountsService,
  IamFindRoleAccountService,
  IamFindRoleAccountByIdService,
  IamUpdateRoleAccountByIdService,
  IamUpdateRolesAccountsService,
  IamDeleteRoleAccountByIdService,
  IamDeleteRolesAccountsService,
];
