/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
// 1 - export DTOs
export { IamCreateTenantAccountDto } from './dto/iam-create-tenant-account.dto.js';
export { IamTenantAccountDto } from './dto/iam-tenant-account.dto.js';
export { IamUpdateTenantAccountByIdDto } from './dto/iam-update-tenant-account-by-id.dto.js';
export { IamUpdateTenantsAccountsDto } from './dto/iam-update-tenants-accounts.dto.js';

// 2 - export controllers
export {
  IamCreateTenantAccountController,
  IamCreateTenantsAccountsController,
  IamDeleteTenantAccountByIdController,
  IamDeleteTenantsAccountsController,
  IamFindTenantAccountByIdController,
  IamFindTenantAccountController,
  IamGetTenantsAccountsController,
  IamPaginateTenantsAccountsController,
  IamUpdateTenantAccountByIdController,
  IamUpdateTenantsAccountsController,
};

// 3 - export resolvers
export {
  IamCreateTenantAccountResolver,
  IamCreateTenantsAccountsResolver,
  IamDeleteTenantAccountByIdResolver,
  IamDeleteTenantsAccountsResolver,
  IamFindTenantAccountByIdResolver,
  IamFindTenantAccountResolver,
  IamGetTenantsAccountsResolver,
  IamPaginateTenantsAccountsResolver,
  IamUpdateTenantAccountByIdResolver,
  IamUpdateTenantsAccountsResolver,
};

// 4 - import controllers
import { IamCreateTenantAccountController } from './controllers/iam-create-tenant-account.controller.js';
import { IamCreateTenantsAccountsController } from './controllers/iam-create-tenants-accounts.controller.js';
import { IamDeleteTenantAccountByIdController } from './controllers/iam-delete-tenant-account-by-id.controller.js';
import { IamDeleteTenantsAccountsController } from './controllers/iam-delete-tenants-accounts.controller.js';
import { IamFindTenantAccountByIdController } from './controllers/iam-find-tenant-account-by-id.controller.js';
import { IamFindTenantAccountController } from './controllers/iam-find-tenant-account.controller.js';
import { IamGetTenantsAccountsController } from './controllers/iam-get-tenants-accounts.controller.js';
import { IamPaginateTenantsAccountsController } from './controllers/iam-paginate-tenants-accounts.controller.js';
import { IamUpdateTenantAccountByIdController } from './controllers/iam-update-tenant-account-by-id.controller.js';
import { IamUpdateTenantsAccountsController } from './controllers/iam-update-tenants-accounts.controller.js';

// 5 - import resolvers
import { IamCreateTenantAccountResolver } from './resolvers/iam-create-tenant-account.resolver.js';
import { IamCreateTenantsAccountsResolver } from './resolvers/iam-create-tenants-accounts.resolver.js';
import { IamDeleteTenantAccountByIdResolver } from './resolvers/iam-delete-tenant-account-by-id.resolver.js';
import { IamDeleteTenantsAccountsResolver } from './resolvers/iam-delete-tenants-accounts.resolver.js';
import { IamFindTenantAccountByIdResolver } from './resolvers/iam-find-tenant-account-by-id.resolver.js';
import { IamFindTenantAccountResolver } from './resolvers/iam-find-tenant-account.resolver.js';
import { IamGetTenantsAccountsResolver } from './resolvers/iam-get-tenants-accounts.resolver.js';
import { IamPaginateTenantsAccountsResolver } from './resolvers/iam-paginate-tenants-accounts.resolver.js';
import { IamUpdateTenantAccountByIdResolver } from './resolvers/iam-update-tenant-account-by-id.resolver.js';
import { IamUpdateTenantsAccountsResolver } from './resolvers/iam-update-tenants-accounts.resolver.js';

export const IamTenantAccountApiControllers = [
  IamCreateTenantAccountController,
  IamCreateTenantsAccountsController,
  IamPaginateTenantsAccountsController,
  IamGetTenantsAccountsController,
  IamFindTenantAccountByIdController,
  IamFindTenantAccountController,
  IamUpdateTenantAccountByIdController,
  IamUpdateTenantsAccountsController,
  IamDeleteTenantAccountByIdController,
  IamDeleteTenantsAccountsController,
];

export const IamTenantAccountApiResolvers = [
  IamCreateTenantAccountResolver,
  IamCreateTenantsAccountsResolver,
  IamPaginateTenantsAccountsResolver,
  IamGetTenantsAccountsResolver,
  IamFindTenantAccountByIdResolver,
  IamFindTenantAccountResolver,
  IamUpdateTenantAccountByIdResolver,
  IamUpdateTenantsAccountsResolver,
  IamDeleteTenantAccountByIdResolver,
  IamDeleteTenantsAccountsResolver,
];
