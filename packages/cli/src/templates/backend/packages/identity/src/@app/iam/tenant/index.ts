/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleTenantRepository } from './infrastructure/drizzle/iam-drizzle-tenant.repository.js';
export { iamTenantTable } from './infrastructure/drizzle/iam-drizzle-tenant.schema.js';

// 3 - import services
import { IamCreateTenantService } from './application/create/iam-create-tenant.service.js';
import { IamDeleteTenantByIdService } from './application/delete/iam-delete-tenant-by-id.service.js';
import { IamFindTenantByIdService } from './application/find/iam-find-tenant-by-id.service.js';
import { IamGetTenantsService } from './application/get/iam-get-tenants.service.js';
import { IamPaginateTenantsService } from './application/paginate/iam-paginate-tenants.service.js';
import { IamUpdateTenantByIdService } from './application/update/iam-update-tenant-by-id.service.js';

// 4 - import handlers
import { IamCreateTenantHandler } from './application/create/iam-create-tenant.handler.js';
import { IamDeleteTenantByIdHandler } from './application/delete/iam-delete-tenant-by-id.handler.js';
import { IamFindTenantByIdHandler } from './application/find/iam-find-tenant-by-id.handler.js';
import { IamGetTenantsHandler } from './application/get/iam-get-tenants.handler.js';
import { IamPaginateTenantsHandler } from './application/paginate/iam-paginate-tenants.handler.js';
import { IamUpdateTenantByIdHandler } from './application/update/iam-update-tenant-by-id.handler.js';

// 5 - export services
export {
  IamCreateTenantService,
  IamDeleteTenantByIdService,
  IamFindTenantByIdService,
  IamGetTenantsService,
  IamPaginateTenantsService,
  IamUpdateTenantByIdService,
};

// 6 - export handlers
export {
  IamCreateTenantHandler,
  IamDeleteTenantByIdHandler,
  IamFindTenantByIdHandler,
  IamGetTenantsHandler,
  IamPaginateTenantsHandler,
  IamUpdateTenantByIdHandler,
};

export const IamTenantHandlers = [
  IamCreateTenantHandler,
  IamPaginateTenantsHandler,
  IamGetTenantsHandler,
  IamFindTenantByIdHandler,
  IamUpdateTenantByIdHandler,
  IamDeleteTenantByIdHandler,
];

export const IamTenantServices = [
  IamCreateTenantService,
  IamPaginateTenantsService,
  IamGetTenantsService,
  IamFindTenantByIdService,
  IamUpdateTenantByIdService,
  IamDeleteTenantByIdService,
];
