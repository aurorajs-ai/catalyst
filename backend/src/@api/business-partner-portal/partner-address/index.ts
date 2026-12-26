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
  BusinessPartnerPortalDeletePartnerAddressByIdController,
  BusinessPartnerPortalFindPartnerAddressByIdController,
  BusinessPartnerPortalFindPartnerAddressController,
  BusinessPartnerPortalGetPartnerAddressesController,
  BusinessPartnerPortalPaginatePartnerAddressesController,
  BusinessPartnerPortalUpdatePartnerAddressByIdController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreatePartnerAddressResolver,
  BusinessPartnerPortalDeletePartnerAddressByIdResolver,
  BusinessPartnerPortalFindPartnerAddressByIdResolver,
  BusinessPartnerPortalFindPartnerAddressResolver,
  BusinessPartnerPortalGetPartnerAddressesResolver,
  BusinessPartnerPortalPaginatePartnerAddressesResolver,
  BusinessPartnerPortalUpdatePartnerAddressByIdResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreatePartnerAddressController } from './controllers/business-partner-portal-create-partner-address.controller.js';
import { BusinessPartnerPortalDeletePartnerAddressByIdController } from './controllers/business-partner-portal-delete-partner-address-by-id.controller.js';
import { BusinessPartnerPortalFindPartnerAddressByIdController } from './controllers/business-partner-portal-find-partner-address-by-id.controller.js';
import { BusinessPartnerPortalFindPartnerAddressController } from './controllers/business-partner-portal-find-partner-address.controller.js';
import { BusinessPartnerPortalGetPartnerAddressesController } from './controllers/business-partner-portal-get-partner-addresses.controller.js';
import { BusinessPartnerPortalPaginatePartnerAddressesController } from './controllers/business-partner-portal-paginate-partner-addresses.controller.js';
import { BusinessPartnerPortalUpdatePartnerAddressByIdController } from './controllers/business-partner-portal-update-partner-address-by-id.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreatePartnerAddressResolver } from './resolvers/business-partner-portal-create-partner-address.resolver.js';
import { BusinessPartnerPortalDeletePartnerAddressByIdResolver } from './resolvers/business-partner-portal-delete-partner-address-by-id.resolver.js';
import { BusinessPartnerPortalFindPartnerAddressByIdResolver } from './resolvers/business-partner-portal-find-partner-address-by-id.resolver.js';
import { BusinessPartnerPortalFindPartnerAddressResolver } from './resolvers/business-partner-portal-find-partner-address.resolver.js';
import { BusinessPartnerPortalGetPartnerAddressesResolver } from './resolvers/business-partner-portal-get-partner-addresses.resolver.js';
import { BusinessPartnerPortalPaginatePartnerAddressesResolver } from './resolvers/business-partner-portal-paginate-partner-addresses.resolver.js';
import { BusinessPartnerPortalUpdatePartnerAddressByIdResolver } from './resolvers/business-partner-portal-update-partner-address-by-id.resolver.js';

export const BusinessPartnerPortalPartnerAddressApiControllers = [
  BusinessPartnerPortalCreatePartnerAddressController,
  BusinessPartnerPortalPaginatePartnerAddressesController,
  BusinessPartnerPortalGetPartnerAddressesController,
  BusinessPartnerPortalFindPartnerAddressByIdController,
  BusinessPartnerPortalFindPartnerAddressController,
  BusinessPartnerPortalUpdatePartnerAddressByIdController,
  BusinessPartnerPortalDeletePartnerAddressByIdController,
];

export const BusinessPartnerPortalPartnerAddressApiResolvers = [
  BusinessPartnerPortalCreatePartnerAddressResolver,
  BusinessPartnerPortalPaginatePartnerAddressesResolver,
  BusinessPartnerPortalGetPartnerAddressesResolver,
  BusinessPartnerPortalFindPartnerAddressByIdResolver,
  BusinessPartnerPortalFindPartnerAddressResolver,
  BusinessPartnerPortalUpdatePartnerAddressByIdResolver,
  BusinessPartnerPortalDeletePartnerAddressByIdResolver,
];
