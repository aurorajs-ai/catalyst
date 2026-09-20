/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleTenantAccountRepository } from './infrastructure/drizzle/iam-drizzle-tenant-account.repository.js';
export { iamTenantAccountTable } from './infrastructure/drizzle/iam-drizzle-tenant-account.schema.js';

// 3 - import services
import { IamCreateTenantAccountService } from './application/create/iam-create-tenant-account.service.js';
import { IamCreateTenantsAccountsService } from './application/create/iam-create-tenants-accounts.service.js';
import { IamDeleteTenantAccountByIdService } from './application/delete/iam-delete-tenant-account-by-id.service.js';
import { IamDeleteTenantsAccountsService } from './application/delete/iam-delete-tenants-accounts.service.js';
import { IamFindTenantAccountByIdService } from './application/find/iam-find-tenant-account-by-id.service.js';
import { IamFindTenantAccountService } from './application/find/iam-find-tenant-account.service.js';
import { IamGetTenantsAccountsService } from './application/get/iam-get-tenants-accounts.service.js';
import { IamPaginateTenantsAccountsService } from './application/paginate/iam-paginate-tenants-accounts.service.js';
import { IamUpdateTenantAccountByIdService } from './application/update/iam-update-tenant-account-by-id.service.js';
import { IamUpdateTenantsAccountsService } from './application/update/iam-update-tenants-accounts.service.js';

// 4 - import handlers
import { IamCreateTenantAccountHandler } from './application/create/iam-create-tenant-account.handler.js';
import { IamCreateTenantsAccountsHandler } from './application/create/iam-create-tenants-accounts.handler.js';
import { IamDeleteTenantAccountByIdHandler } from './application/delete/iam-delete-tenant-account-by-id.handler.js';
import { IamDeleteTenantsAccountsHandler } from './application/delete/iam-delete-tenants-accounts.handler.js';
import { IamFindTenantAccountByIdHandler } from './application/find/iam-find-tenant-account-by-id.handler.js';
import { IamFindTenantAccountHandler } from './application/find/iam-find-tenant-account.handler.js';
import { IamGetTenantsAccountsHandler } from './application/get/iam-get-tenants-accounts.handler.js';
import { IamPaginateTenantsAccountsHandler } from './application/paginate/iam-paginate-tenants-accounts.handler.js';
import { IamUpdateTenantAccountByIdHandler } from './application/update/iam-update-tenant-account-by-id.handler.js';
import { IamUpdateTenantsAccountsHandler } from './application/update/iam-update-tenants-accounts.handler.js';

// 5 - export services
export {
  IamCreateTenantAccountService,
  IamCreateTenantsAccountsService,
  IamDeleteTenantAccountByIdService,
  IamDeleteTenantsAccountsService,
  IamFindTenantAccountByIdService,
  IamFindTenantAccountService,
  IamGetTenantsAccountsService,
  IamPaginateTenantsAccountsService,
  IamUpdateTenantAccountByIdService,
  IamUpdateTenantsAccountsService,
};

// 6 - export handlers
export {
  IamCreateTenantAccountHandler,
  IamCreateTenantsAccountsHandler,
  IamDeleteTenantAccountByIdHandler,
  IamDeleteTenantsAccountsHandler,
  IamFindTenantAccountByIdHandler,
  IamFindTenantAccountHandler,
  IamGetTenantsAccountsHandler,
  IamPaginateTenantsAccountsHandler,
  IamUpdateTenantAccountByIdHandler,
  IamUpdateTenantsAccountsHandler,
};

export const IamTenantAccountHandlers = [
  IamCreateTenantAccountHandler,
  IamCreateTenantsAccountsHandler,
  IamPaginateTenantsAccountsHandler,
  IamGetTenantsAccountsHandler,
  IamFindTenantAccountByIdHandler,
  IamFindTenantAccountHandler,
  IamUpdateTenantAccountByIdHandler,
  IamUpdateTenantsAccountsHandler,
  IamDeleteTenantAccountByIdHandler,
  IamDeleteTenantsAccountsHandler,
];

export const IamTenantAccountServices = [
  IamCreateTenantAccountService,
  IamCreateTenantsAccountsService,
  IamPaginateTenantsAccountsService,
  IamGetTenantsAccountsService,
  IamFindTenantAccountService,
  IamFindTenantAccountByIdService,
  IamUpdateTenantAccountByIdService,
  IamUpdateTenantsAccountsService,
  IamDeleteTenantAccountByIdService,
  IamDeleteTenantsAccountsService,
];
