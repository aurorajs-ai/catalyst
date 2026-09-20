/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
// 1 - export DTOs
export { IamCreateTenantDto } from './dto/iam-create-tenant.dto.js';
export { IamTenantDto } from './dto/iam-tenant.dto.js';
export { IamUpdateTenantByIdDto } from './dto/iam-update-tenant-by-id.dto.js';
export { IamUpdateTenantsDto } from './dto/iam-update-tenants.dto.js';

// 2 - export controllers
export {
  IamCreateTenantController,
  IamCreateTenantsController,
  IamDeleteTenantByIdController,
  IamDeleteTenantsController,
  IamFindTenantByIdController,
  IamFindTenantController,
  IamGetTenantsController,
  IamGetWithTenantConstraintTenantsController,
  IamPaginateTenantsController,
  IamPaginateWithTenantConstraintTenantsController,
  IamUpdateTenantByIdController,
  IamUpdateTenantsController,
};

// 3 - export resolvers
export {
  IamCreateTenantResolver,
  IamCreateTenantsResolver,
  IamDeleteTenantByIdResolver,
  IamDeleteTenantsResolver,
  IamFindTenantByIdResolver,
  IamFindTenantResolver,
  IamGetTenantsResolver,
  IamGetWithTenantConstraintTenantsResolver,
  IamPaginateTenantsResolver,
  IamPaginateWithTenantConstraintTenantsResolver,
  IamUpdateTenantByIdResolver,
  IamUpdateTenantsResolver,
};

// 4 - import controllers
import { IamCreateTenantController } from './controllers/iam-create-tenant.controller.js';
import { IamCreateTenantsController } from './controllers/iam-create-tenants.controller.js';
import { IamDeleteTenantByIdController } from './controllers/iam-delete-tenant-by-id.controller.js';
import { IamDeleteTenantsController } from './controllers/iam-delete-tenants.controller.js';
import { IamFindTenantByIdController } from './controllers/iam-find-tenant-by-id.controller.js';
import { IamFindTenantController } from './controllers/iam-find-tenant.controller.js';
import { IamGetTenantsController } from './controllers/iam-get-tenants.controller.js';
import { IamGetWithTenantConstraintTenantsController } from './controllers/iam-get-with-tenant-constraint-tenants.controller.js';
import { IamPaginateTenantsController } from './controllers/iam-paginate-tenants.controller.js';
import { IamPaginateWithTenantConstraintTenantsController } from './controllers/iam-paginate-with-tenant-constraint-tenants.controller.js';
import { IamUpdateTenantByIdController } from './controllers/iam-update-tenant-by-id.controller.js';
import { IamUpdateTenantsController } from './controllers/iam-update-tenants.controller.js';

// 5 - import resolvers
import { IamCreateTenantResolver } from './resolvers/iam-create-tenant.resolver.js';
import { IamCreateTenantsResolver } from './resolvers/iam-create-tenants.resolver.js';
import { IamDeleteTenantByIdResolver } from './resolvers/iam-delete-tenant-by-id.resolver.js';
import { IamDeleteTenantsResolver } from './resolvers/iam-delete-tenants.resolver.js';
import { IamFindTenantByIdResolver } from './resolvers/iam-find-tenant-by-id.resolver.js';
import { IamFindTenantResolver } from './resolvers/iam-find-tenant.resolver.js';
import { IamGetTenantsResolver } from './resolvers/iam-get-tenants.resolver.js';
import { IamGetWithTenantConstraintTenantsResolver } from './resolvers/iam-get-with-tenant-constraint-tenants.resolver.js';
import { IamPaginateTenantsResolver } from './resolvers/iam-paginate-tenants.resolver.js';
import { IamPaginateWithTenantConstraintTenantsResolver } from './resolvers/iam-paginate-with-tenant-constraint-tenants.resolver.js';
import { IamUpdateTenantByIdResolver } from './resolvers/iam-update-tenant-by-id.resolver.js';
import { IamUpdateTenantsResolver } from './resolvers/iam-update-tenants.resolver.js';

export const IamTenantApiControllers = [
  IamCreateTenantController,
  IamCreateTenantsController,
  IamPaginateTenantsController,
  IamGetTenantsController,
  IamFindTenantByIdController,
  IamFindTenantController,
  IamUpdateTenantByIdController,
  IamUpdateTenantsController,
  IamDeleteTenantByIdController,
  IamDeleteTenantsController,
  IamGetWithTenantConstraintTenantsController,
  IamPaginateWithTenantConstraintTenantsController,
];

export const IamTenantApiResolvers = [
  IamCreateTenantResolver,
  IamCreateTenantsResolver,
  IamPaginateTenantsResolver,
  IamGetTenantsResolver,
  IamFindTenantByIdResolver,
  IamFindTenantResolver,
  IamUpdateTenantByIdResolver,
  IamUpdateTenantsResolver,
  IamDeleteTenantByIdResolver,
  IamDeleteTenantsResolver,
  IamGetWithTenantConstraintTenantsResolver,
  IamPaginateWithTenantConstraintTenantsResolver,
];
