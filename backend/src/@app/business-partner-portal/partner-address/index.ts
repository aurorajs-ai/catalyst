/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { BusinessPartnerPortalDrizzlePartnerAddressRepository } from './infrastructure/drizzle/business-partner-portal-drizzle-partner-address.repository.js';
export { businessPartnerPortalPartnerAddressTable } from './infrastructure/drizzle/business-partner-portal-drizzle-partner-address.schema.js';

// 3 - import services
import { BusinessPartnerPortalCreatePartnerAddressService } from './application/create/business-partner-portal-create-partner-address.service.js';
import { BusinessPartnerPortalDeletePartnerAddressByIdService } from './application/delete/business-partner-portal-delete-partner-address-by-id.service.js';
import { BusinessPartnerPortalFindPartnerAddressByIdService } from './application/find/business-partner-portal-find-partner-address-by-id.service.js';
import { BusinessPartnerPortalFindPartnerAddressService } from './application/find/business-partner-portal-find-partner-address.service.js';
import { BusinessPartnerPortalGetPartnerAddressesService } from './application/get/business-partner-portal-get-partner-addresses.service.js';
import { BusinessPartnerPortalPaginatePartnerAddressesService } from './application/paginate/business-partner-portal-paginate-partner-addresses.service.js';
import { BusinessPartnerPortalUpdatePartnerAddressByIdService } from './application/update/business-partner-portal-update-partner-address-by-id.service.js';

// 4 - import handlers
import { BusinessPartnerPortalCreatePartnerAddressHandler } from './application/create/business-partner-portal-create-partner-address.handler.js';
import { BusinessPartnerPortalDeletePartnerAddressByIdHandler } from './application/delete/business-partner-portal-delete-partner-address-by-id.handler.js';
import { BusinessPartnerPortalFindPartnerAddressByIdHandler } from './application/find/business-partner-portal-find-partner-address-by-id.handler.js';
import { BusinessPartnerPortalFindPartnerAddressHandler } from './application/find/business-partner-portal-find-partner-address.handler.js';
import { BusinessPartnerPortalGetPartnerAddressesHandler } from './application/get/business-partner-portal-get-partner-addresses.handler.js';
import { BusinessPartnerPortalPaginatePartnerAddressesHandler } from './application/paginate/business-partner-portal-paginate-partner-addresses.handler.js';
import { BusinessPartnerPortalUpdatePartnerAddressByIdHandler } from './application/update/business-partner-portal-update-partner-address-by-id.handler.js';

// 5 - export services
export {
  BusinessPartnerPortalCreatePartnerAddressService,
  BusinessPartnerPortalDeletePartnerAddressByIdService,
  BusinessPartnerPortalFindPartnerAddressByIdService,
  BusinessPartnerPortalFindPartnerAddressService,
  BusinessPartnerPortalGetPartnerAddressesService,
  BusinessPartnerPortalPaginatePartnerAddressesService,
  BusinessPartnerPortalUpdatePartnerAddressByIdService,
};

// 6 - export handlers
export {
  BusinessPartnerPortalCreatePartnerAddressHandler,
  BusinessPartnerPortalDeletePartnerAddressByIdHandler,
  BusinessPartnerPortalFindPartnerAddressByIdHandler,
  BusinessPartnerPortalFindPartnerAddressHandler,
  BusinessPartnerPortalGetPartnerAddressesHandler,
  BusinessPartnerPortalPaginatePartnerAddressesHandler,
  BusinessPartnerPortalUpdatePartnerAddressByIdHandler,
};

export const BusinessPartnerPortalPartnerAddressHandlers = [
  BusinessPartnerPortalCreatePartnerAddressHandler,
  BusinessPartnerPortalPaginatePartnerAddressesHandler,
  BusinessPartnerPortalGetPartnerAddressesHandler,
  BusinessPartnerPortalFindPartnerAddressByIdHandler,
  BusinessPartnerPortalFindPartnerAddressHandler,
  BusinessPartnerPortalUpdatePartnerAddressByIdHandler,
  BusinessPartnerPortalDeletePartnerAddressByIdHandler,
];

export const BusinessPartnerPortalPartnerAddressServices = [
  BusinessPartnerPortalCreatePartnerAddressService,
  BusinessPartnerPortalPaginatePartnerAddressesService,
  BusinessPartnerPortalGetPartnerAddressesService,
  BusinessPartnerPortalFindPartnerAddressService,
  BusinessPartnerPortalFindPartnerAddressByIdService,
  BusinessPartnerPortalUpdatePartnerAddressByIdService,
  BusinessPartnerPortalDeletePartnerAddressByIdService,
];
