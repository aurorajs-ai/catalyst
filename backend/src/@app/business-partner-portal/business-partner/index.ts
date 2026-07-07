/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { BusinessPartnerPortalDrizzleBusinessPartnerRepository } from './infrastructure/drizzle/business-partner-portal-drizzle-business-partner.repository';
export { businessPartnerPortalBusinessPartnerTable } from './infrastructure/drizzle/business-partner-portal-drizzle-business-partner.schema';

// 3 - import services
import { BusinessPartnerPortalCreateBusinessPartnerService } from './application/create/business-partner-portal-create-business-partner.service';
import { BusinessPartnerPortalDeleteBusinessPartnerByIdService } from './application/delete/business-partner-portal-delete-business-partner-by-id.service';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from './application/find/business-partner-portal-find-business-partner-by-id.service';
import { BusinessPartnerPortalFindBusinessPartnerService } from './application/find/business-partner-portal-find-business-partner.service';
import { BusinessPartnerPortalGetBusinessPartnersService } from './application/get/business-partner-portal-get-business-partners.service';
import { BusinessPartnerPortalPaginateBusinessPartnersService } from './application/paginate/business-partner-portal-paginate-business-partners.service';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdService } from './application/update/business-partner-portal-update-business-partner-by-id.service';

// 4 - import handlers
import { BusinessPartnerPortalCreateBusinessPartnerHandler } from './application/create/business-partner-portal-create-business-partner.handler';
import { BusinessPartnerPortalDeleteBusinessPartnerByIdHandler } from './application/delete/business-partner-portal-delete-business-partner-by-id.handler';
import { BusinessPartnerPortalFindBusinessPartnerByIdHandler } from './application/find/business-partner-portal-find-business-partner-by-id.handler';
import { BusinessPartnerPortalFindBusinessPartnerHandler } from './application/find/business-partner-portal-find-business-partner.handler';
import { BusinessPartnerPortalGetBusinessPartnersHandler } from './application/get/business-partner-portal-get-business-partners.handler';
import { BusinessPartnerPortalPaginateBusinessPartnersHandler } from './application/paginate/business-partner-portal-paginate-business-partners.handler';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdHandler } from './application/update/business-partner-portal-update-business-partner-by-id.handler';

// 5 - export services
export {
  BusinessPartnerPortalCreateBusinessPartnerService,
  BusinessPartnerPortalDeleteBusinessPartnerByIdService,
  BusinessPartnerPortalFindBusinessPartnerByIdService,
  BusinessPartnerPortalFindBusinessPartnerService,
  BusinessPartnerPortalGetBusinessPartnersService,
  BusinessPartnerPortalPaginateBusinessPartnersService,
  BusinessPartnerPortalUpdateBusinessPartnerByIdService,
};

// 6 - export handlers
export {
  BusinessPartnerPortalCreateBusinessPartnerHandler,
  BusinessPartnerPortalDeleteBusinessPartnerByIdHandler,
  BusinessPartnerPortalFindBusinessPartnerByIdHandler,
  BusinessPartnerPortalFindBusinessPartnerHandler,
  BusinessPartnerPortalGetBusinessPartnersHandler,
  BusinessPartnerPortalPaginateBusinessPartnersHandler,
  BusinessPartnerPortalUpdateBusinessPartnerByIdHandler,
};

export const BusinessPartnerPortalBusinessPartnerHandlers = [
  BusinessPartnerPortalCreateBusinessPartnerHandler,
  BusinessPartnerPortalPaginateBusinessPartnersHandler,
  BusinessPartnerPortalGetBusinessPartnersHandler,
  BusinessPartnerPortalFindBusinessPartnerByIdHandler,
  BusinessPartnerPortalFindBusinessPartnerHandler,
  BusinessPartnerPortalUpdateBusinessPartnerByIdHandler,
  BusinessPartnerPortalDeleteBusinessPartnerByIdHandler,
];

export const BusinessPartnerPortalBusinessPartnerServices = [
  BusinessPartnerPortalCreateBusinessPartnerService,
  BusinessPartnerPortalPaginateBusinessPartnersService,
  BusinessPartnerPortalGetBusinessPartnersService,
  BusinessPartnerPortalFindBusinessPartnerService,
  BusinessPartnerPortalFindBusinessPartnerByIdService,
  BusinessPartnerPortalUpdateBusinessPartnerByIdService,
  BusinessPartnerPortalDeleteBusinessPartnerByIdService,
];
