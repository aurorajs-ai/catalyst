/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleTenantRepository } from './infrastructure/drizzle/iam-drizzle-tenant.repository.js';
export { iamTenantTable } from './infrastructure/drizzle/iam-drizzle-tenant.schema.js';

// 3 - import services
import { IamCreateTenantService } from './application/create/iam-create-tenant.service.js';
import { IamCreateTenantsService } from './application/create/iam-create-tenants.service.js';
import { IamDeleteTenantByIdService } from './application/delete/iam-delete-tenant-by-id.service.js';
import { IamDeleteTenantsService } from './application/delete/iam-delete-tenants.service.js';
import { IamFindTenantByIdService } from './application/find/iam-find-tenant-by-id.service.js';
import { IamFindTenantService } from './application/find/iam-find-tenant.service.js';
import { IamGetTenantsService } from './application/get/iam-get-tenants.service.js';
import { IamPaginateTenantsService } from './application/paginate/iam-paginate-tenants.service.js';
import { IamUpdateTenantByIdService } from './application/update/iam-update-tenant-by-id.service.js';
import { IamUpdateTenantsService } from './application/update/iam-update-tenants.service.js';

// 4 - import handlers
import { IamCreateTenantHandler } from './application/create/iam-create-tenant.handler.js';
import { IamCreateTenantsHandler } from './application/create/iam-create-tenants.handler.js';
import { IamDeleteTenantByIdHandler } from './application/delete/iam-delete-tenant-by-id.handler.js';
import { IamDeleteTenantsHandler } from './application/delete/iam-delete-tenants.handler.js';
import { IamFindTenantByIdHandler } from './application/find/iam-find-tenant-by-id.handler.js';
import { IamFindTenantHandler } from './application/find/iam-find-tenant.handler.js';
import { IamGetWithTenantConstraintTenantsHandler } from './application/get-with-tenant-constraint/iam-get-with-tenant-constraint-tenants.handler.js';
import { IamGetTenantsHandler } from './application/get/iam-get-tenants.handler.js';
import { IamPaginateWithTenantConstraintTenantsHandler } from './application/paginate-with-tenant-constraint/iam-paginate-with-tenant-constraint-tenants.handler.js';
import { IamPaginateTenantsHandler } from './application/paginate/iam-paginate-tenants.handler.js';
import { IamUpdateTenantByIdHandler } from './application/update/iam-update-tenant-by-id.handler.js';
import { IamUpdateTenantsHandler } from './application/update/iam-update-tenants.handler.js';

// 5 - export services
export {
  IamCreateTenantService,
  IamCreateTenantsService,
  IamDeleteTenantByIdService,
  IamDeleteTenantsService,
  IamFindTenantByIdService,
  IamFindTenantService,
  IamGetTenantsService,
  IamPaginateTenantsService,
  IamUpdateTenantByIdService,
  IamUpdateTenantsService,
};

// 6 - export handlers
export {
  IamCreateTenantHandler,
  IamCreateTenantsHandler,
  IamDeleteTenantByIdHandler,
  IamDeleteTenantsHandler,
  IamFindTenantByIdHandler,
  IamFindTenantHandler,
  IamGetTenantsHandler,
  IamGetWithTenantConstraintTenantsHandler,
  IamPaginateTenantsHandler,
  IamPaginateWithTenantConstraintTenantsHandler,
  IamUpdateTenantByIdHandler,
  IamUpdateTenantsHandler,
};

export const IamTenantHandlers = [
  IamCreateTenantHandler,
  IamCreateTenantsHandler,
  IamPaginateTenantsHandler,
  IamGetTenantsHandler,
  IamFindTenantByIdHandler,
  IamFindTenantHandler,
  IamUpdateTenantByIdHandler,
  IamUpdateTenantsHandler,
  IamDeleteTenantByIdHandler,
  IamDeleteTenantsHandler,
  IamGetWithTenantConstraintTenantsHandler,
  IamPaginateWithTenantConstraintTenantsHandler,
];

export const IamTenantServices = [
  IamCreateTenantService,
  IamCreateTenantsService,
  IamPaginateTenantsService,
  IamGetTenantsService,
  IamFindTenantService,
  IamFindTenantByIdService,
  IamUpdateTenantByIdService,
  IamUpdateTenantsService,
  IamDeleteTenantByIdService,
  IamDeleteTenantsService,
];
