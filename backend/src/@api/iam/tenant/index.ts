/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
// 1 - export DTOs
export { IamTenantDto } from './dto/iam-tenant.dto.js';
export { IamUpdateTenantByIdDto } from './dto/iam-update-tenant-by-id.dto.js';
export { IamUpdateTenantsDto } from './dto/iam-update-tenants.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  IamCreateTenantResolver,
  IamDeleteTenantByIdResolver,
  IamFindTenantByIdResolver,
  IamGetTenantsResolver,
  IamPaginateTenantsResolver,
  IamUpdateTenantByIdResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { IamCreateTenantResolver } from './resolvers/iam-create-tenant.resolver.js';
import { IamDeleteTenantByIdResolver } from './resolvers/iam-delete-tenant-by-id.resolver.js';
import { IamFindTenantByIdResolver } from './resolvers/iam-find-tenant-by-id.resolver.js';
import { IamGetTenantsResolver } from './resolvers/iam-get-tenants.resolver.js';
import { IamPaginateTenantsResolver } from './resolvers/iam-paginate-tenants.resolver.js';
import { IamUpdateTenantByIdResolver } from './resolvers/iam-update-tenant-by-id.resolver.js';

export const IamTenantApiControllers = [];

export const IamTenantApiResolvers = [
  IamCreateTenantResolver,
  IamPaginateTenantsResolver,
  IamGetTenantsResolver,
  IamFindTenantByIdResolver,
  IamUpdateTenantByIdResolver,
  IamDeleteTenantByIdResolver,
];
