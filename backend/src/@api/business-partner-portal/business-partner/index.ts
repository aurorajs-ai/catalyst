/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalBusinessPartnerDto } from './dto/business-partner-portal-business-partner.dto';
export { BusinessPartnerPortalCreateBusinessPartnerDto } from './dto/business-partner-portal-create-business-partner.dto';
export { BusinessPartnerPortalUpdateBusinessPartnerByIdDto } from './dto/business-partner-portal-update-business-partner-by-id.dto';
export { BusinessPartnerPortalUpdateBusinessPartnersDto } from './dto/business-partner-portal-update-business-partners.dto';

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
import { BusinessPartnerPortalCreateBusinessPartnerController } from './controllers/business-partner-portal-create-business-partner.controller';
import { BusinessPartnerPortalDeleteBusinessPartnerByIdController } from './controllers/business-partner-portal-delete-business-partner-by-id.controller';
import { BusinessPartnerPortalFindBusinessPartnerByIdController } from './controllers/business-partner-portal-find-business-partner-by-id.controller';
import { BusinessPartnerPortalFindBusinessPartnerController } from './controllers/business-partner-portal-find-business-partner.controller';
import { BusinessPartnerPortalGetBusinessPartnersController } from './controllers/business-partner-portal-get-business-partners.controller';
import { BusinessPartnerPortalPaginateBusinessPartnersController } from './controllers/business-partner-portal-paginate-business-partners.controller';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdController } from './controllers/business-partner-portal-update-business-partner-by-id.controller';

// 5 - import resolvers
import { BusinessPartnerPortalCreateBusinessPartnerResolver } from './resolvers/business-partner-portal-create-business-partner.resolver';
import { BusinessPartnerPortalDeleteBusinessPartnerByIdResolver } from './resolvers/business-partner-portal-delete-business-partner-by-id.resolver';
import { BusinessPartnerPortalFindBusinessPartnerByIdResolver } from './resolvers/business-partner-portal-find-business-partner-by-id.resolver';
import { BusinessPartnerPortalFindBusinessPartnerResolver } from './resolvers/business-partner-portal-find-business-partner.resolver';
import { BusinessPartnerPortalGetBusinessPartnersResolver } from './resolvers/business-partner-portal-get-business-partners.resolver';
import { BusinessPartnerPortalPaginateBusinessPartnersResolver } from './resolvers/business-partner-portal-paginate-business-partners.resolver';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdResolver } from './resolvers/business-partner-portal-update-business-partner-by-id.resolver';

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
