/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreatePartnerAddressDto } from './dto/business-partner-portal-create-partner-address.dto.js';
export { BusinessPartnerPortalPartnerAddressDto } from './dto/business-partner-portal-partner-address.dto.js';
export { BusinessPartnerPortalUpdatePartnerAddressByIdDto } from './dto/business-partner-portal-update-partner-address-by-id.dto.js';
export { BusinessPartnerPortalUpdatePartnerAddressesDto } from './dto/business-partner-portal-update-partner-addresses.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreatePartnerAddressController,
  BusinessPartnerPortalCreatePartnerAddressTenantController,
  BusinessPartnerPortalDeleteByIdPartnerAddressTenantController,
  BusinessPartnerPortalDeletePartnerAddressByIdController,
  BusinessPartnerPortalFindByIdPartnerAddressTenantController,
  BusinessPartnerPortalFindPartnerAddressByIdController,
  BusinessPartnerPortalFindPartnerAddressController,
  BusinessPartnerPortalGetPartnerAddressesController,
  BusinessPartnerPortalPaginatePartnerAddressesController,
  BusinessPartnerPortalPaginatePartnerAddressTenantController,
  BusinessPartnerPortalUpdateByIdPartnerAddressTenantController,
  BusinessPartnerPortalUpdatePartnerAddressByIdController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreatePartnerAddressResolver,
  BusinessPartnerPortalCreatePartnerAddressTenantResolver,
  BusinessPartnerPortalDeleteByIdPartnerAddressTenantResolver,
  BusinessPartnerPortalDeletePartnerAddressByIdResolver,
  BusinessPartnerPortalFindByIdPartnerAddressTenantResolver,
  BusinessPartnerPortalFindPartnerAddressByIdResolver,
  BusinessPartnerPortalFindPartnerAddressResolver,
  BusinessPartnerPortalGetPartnerAddressesResolver,
  BusinessPartnerPortalPaginatePartnerAddressesResolver,
  BusinessPartnerPortalPaginatePartnerAddressTenantResolver,
  BusinessPartnerPortalUpdateByIdPartnerAddressTenantResolver,
  BusinessPartnerPortalUpdatePartnerAddressByIdResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreatePartnerAddressTenantController } from './controllers/business-partner-portal-create-partner-address-tenant.controller.js';
import { BusinessPartnerPortalCreatePartnerAddressController } from './controllers/business-partner-portal-create-partner-address.controller.js';
import { BusinessPartnerPortalDeleteByIdPartnerAddressTenantController } from './controllers/business-partner-portal-delete-by-id-partner-address-tenant.controller.js';
import { BusinessPartnerPortalDeletePartnerAddressByIdController } from './controllers/business-partner-portal-delete-partner-address-by-id.controller.js';
import { BusinessPartnerPortalFindByIdPartnerAddressTenantController } from './controllers/business-partner-portal-find-by-id-partner-address-tenant.controller.js';
import { BusinessPartnerPortalFindPartnerAddressByIdController } from './controllers/business-partner-portal-find-partner-address-by-id.controller.js';
import { BusinessPartnerPortalFindPartnerAddressController } from './controllers/business-partner-portal-find-partner-address.controller.js';
import { BusinessPartnerPortalGetPartnerAddressesController } from './controllers/business-partner-portal-get-partner-addresses.controller.js';
import { BusinessPartnerPortalPaginatePartnerAddressTenantController } from './controllers/business-partner-portal-paginate-partner-address-tenant.controller.js';
import { BusinessPartnerPortalPaginatePartnerAddressesController } from './controllers/business-partner-portal-paginate-partner-addresses.controller.js';
import { BusinessPartnerPortalUpdateByIdPartnerAddressTenantController } from './controllers/business-partner-portal-update-by-id-partner-address-tenant.controller.js';
import { BusinessPartnerPortalUpdatePartnerAddressByIdController } from './controllers/business-partner-portal-update-partner-address-by-id.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreatePartnerAddressTenantResolver } from './resolvers/business-partner-portal-create-partner-address-tenant.resolver.js';
import { BusinessPartnerPortalCreatePartnerAddressResolver } from './resolvers/business-partner-portal-create-partner-address.resolver.js';
import { BusinessPartnerPortalDeleteByIdPartnerAddressTenantResolver } from './resolvers/business-partner-portal-delete-by-id-partner-address-tenant.resolver.js';
import { BusinessPartnerPortalDeletePartnerAddressByIdResolver } from './resolvers/business-partner-portal-delete-partner-address-by-id.resolver.js';
import { BusinessPartnerPortalFindByIdPartnerAddressTenantResolver } from './resolvers/business-partner-portal-find-by-id-partner-address-tenant.resolver.js';
import { BusinessPartnerPortalFindPartnerAddressByIdResolver } from './resolvers/business-partner-portal-find-partner-address-by-id.resolver.js';
import { BusinessPartnerPortalFindPartnerAddressResolver } from './resolvers/business-partner-portal-find-partner-address.resolver.js';
import { BusinessPartnerPortalGetPartnerAddressesResolver } from './resolvers/business-partner-portal-get-partner-addresses.resolver.js';
import { BusinessPartnerPortalPaginatePartnerAddressTenantResolver } from './resolvers/business-partner-portal-paginate-partner-address-tenant.resolver.js';
import { BusinessPartnerPortalPaginatePartnerAddressesResolver } from './resolvers/business-partner-portal-paginate-partner-addresses.resolver.js';
import { BusinessPartnerPortalUpdateByIdPartnerAddressTenantResolver } from './resolvers/business-partner-portal-update-by-id-partner-address-tenant.resolver.js';
import { BusinessPartnerPortalUpdatePartnerAddressByIdResolver } from './resolvers/business-partner-portal-update-partner-address-by-id.resolver.js';

export const BusinessPartnerPortalPartnerAddressApiControllers = [
  BusinessPartnerPortalCreatePartnerAddressController,
  BusinessPartnerPortalPaginatePartnerAddressesController,
  BusinessPartnerPortalGetPartnerAddressesController,
  BusinessPartnerPortalFindPartnerAddressByIdController,
  BusinessPartnerPortalFindPartnerAddressController,
  BusinessPartnerPortalUpdatePartnerAddressByIdController,
  BusinessPartnerPortalDeletePartnerAddressByIdController,
  BusinessPartnerPortalPaginatePartnerAddressTenantController,
  BusinessPartnerPortalFindByIdPartnerAddressTenantController,
  BusinessPartnerPortalCreatePartnerAddressTenantController,
  BusinessPartnerPortalUpdateByIdPartnerAddressTenantController,
  BusinessPartnerPortalDeleteByIdPartnerAddressTenantController,
];

export const BusinessPartnerPortalPartnerAddressApiResolvers = [
  BusinessPartnerPortalCreatePartnerAddressResolver,
  BusinessPartnerPortalPaginatePartnerAddressesResolver,
  BusinessPartnerPortalGetPartnerAddressesResolver,
  BusinessPartnerPortalFindPartnerAddressByIdResolver,
  BusinessPartnerPortalFindPartnerAddressResolver,
  BusinessPartnerPortalUpdatePartnerAddressByIdResolver,
  BusinessPartnerPortalDeletePartnerAddressByIdResolver,
  BusinessPartnerPortalPaginatePartnerAddressTenantResolver,
  BusinessPartnerPortalFindByIdPartnerAddressTenantResolver,
  BusinessPartnerPortalCreatePartnerAddressTenantResolver,
  BusinessPartnerPortalUpdateByIdPartnerAddressTenantResolver,
  BusinessPartnerPortalDeleteByIdPartnerAddressTenantResolver,
];
