/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalBusinessPartnerDto } from './dto/business-partner-portal-business-partner.dto.js';
export { BusinessPartnerPortalCreateBusinessPartnerDto } from './dto/business-partner-portal-create-business-partner.dto.js';
export { BusinessPartnerPortalUpdateBusinessPartnerByIdDto } from './dto/business-partner-portal-update-business-partner-by-id.dto.js';
export { BusinessPartnerPortalUpdateBusinessPartnersDto } from './dto/business-partner-portal-update-business-partners.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateBusinessPartnerController,
  BusinessPartnerPortalDeleteBusinessPartnerByIdController,
  BusinessPartnerPortalFindBusinessPartnerByIdController,
  BusinessPartnerPortalFindBusinessPartnerController,
  BusinessPartnerPortalGetBusinessPartnersController,
  BusinessPartnerPortalPaginateBusinessPartnersController,
  BusinessPartnerPortalUpdateBusinessPartnerByIdController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateBusinessPartnerResolver,
  BusinessPartnerPortalDeleteBusinessPartnerByIdResolver,
  BusinessPartnerPortalFindBusinessPartnerByIdResolver,
  BusinessPartnerPortalFindBusinessPartnerResolver,
  BusinessPartnerPortalGetBusinessPartnersResolver,
  BusinessPartnerPortalPaginateBusinessPartnersResolver,
  BusinessPartnerPortalUpdateBusinessPartnerByIdResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateBusinessPartnerController } from './controllers/business-partner-portal-create-business-partner.controller.js';
import { BusinessPartnerPortalDeleteBusinessPartnerByIdController } from './controllers/business-partner-portal-delete-business-partner-by-id.controller.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdController } from './controllers/business-partner-portal-find-business-partner-by-id.controller.js';
import { BusinessPartnerPortalFindBusinessPartnerController } from './controllers/business-partner-portal-find-business-partner.controller.js';
import { BusinessPartnerPortalGetBusinessPartnersController } from './controllers/business-partner-portal-get-business-partners.controller.js';
import { BusinessPartnerPortalPaginateBusinessPartnersController } from './controllers/business-partner-portal-paginate-business-partners.controller.js';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdController } from './controllers/business-partner-portal-update-business-partner-by-id.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateBusinessPartnerResolver } from './resolvers/business-partner-portal-create-business-partner.resolver.js';
import { BusinessPartnerPortalDeleteBusinessPartnerByIdResolver } from './resolvers/business-partner-portal-delete-business-partner-by-id.resolver.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdResolver } from './resolvers/business-partner-portal-find-business-partner-by-id.resolver.js';
import { BusinessPartnerPortalFindBusinessPartnerResolver } from './resolvers/business-partner-portal-find-business-partner.resolver.js';
import { BusinessPartnerPortalGetBusinessPartnersResolver } from './resolvers/business-partner-portal-get-business-partners.resolver.js';
import { BusinessPartnerPortalPaginateBusinessPartnersResolver } from './resolvers/business-partner-portal-paginate-business-partners.resolver.js';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdResolver } from './resolvers/business-partner-portal-update-business-partner-by-id.resolver.js';

export const BusinessPartnerPortalBusinessPartnerApiControllers = [
  BusinessPartnerPortalCreateBusinessPartnerController,
  BusinessPartnerPortalPaginateBusinessPartnersController,
  BusinessPartnerPortalGetBusinessPartnersController,
  BusinessPartnerPortalFindBusinessPartnerByIdController,
  BusinessPartnerPortalFindBusinessPartnerController,
  BusinessPartnerPortalUpdateBusinessPartnerByIdController,
  BusinessPartnerPortalDeleteBusinessPartnerByIdController,
];

export const BusinessPartnerPortalBusinessPartnerApiResolvers = [
  BusinessPartnerPortalCreateBusinessPartnerResolver,
  BusinessPartnerPortalPaginateBusinessPartnersResolver,
  BusinessPartnerPortalGetBusinessPartnersResolver,
  BusinessPartnerPortalFindBusinessPartnerByIdResolver,
  BusinessPartnerPortalFindBusinessPartnerResolver,
  BusinessPartnerPortalUpdateBusinessPartnerByIdResolver,
  BusinessPartnerPortalDeleteBusinessPartnerByIdResolver,
];
