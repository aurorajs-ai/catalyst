/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalBusinessPartnerLegalEntityDto } from './dto/business-partner-portal-business-partner-legal-entity.dto.js';
export { BusinessPartnerPortalCreateBusinessPartnerLegalEntityDto } from './dto/business-partner-portal-create-business-partner-legal-entity.dto.js';
export { BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdDto } from './dto/business-partner-portal-update-business-partner-legal-entity-by-id.dto.js';
export { BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesDto } from './dto/business-partner-portal-update-business-partners-legal-entities.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityController,
  BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesController,
  BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdController,
  BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesController,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdController,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityController,
  BusinessPartnerPortalGetBusinessPartnersLegalEntitiesController,
  BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesController,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdController,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityResolver,
  BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesResolver,
  BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdResolver,
  BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesResolver,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdResolver,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityResolver,
  BusinessPartnerPortalGetBusinessPartnersLegalEntitiesResolver,
  BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesResolver,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdResolver,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateBusinessPartnerLegalEntityController } from './controllers/business-partner-portal-create-business-partner-legal-entity.controller.js';
import { BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesController } from './controllers/business-partner-portal-create-business-partners-legal-entities.controller.js';
import { BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdController } from './controllers/business-partner-portal-delete-business-partner-legal-entity-by-id.controller.js';
import { BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesController } from './controllers/business-partner-portal-delete-business-partners-legal-entities.controller.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdController } from './controllers/business-partner-portal-find-business-partner-legal-entity-by-id.controller.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityController } from './controllers/business-partner-portal-find-business-partner-legal-entity.controller.js';
import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesController } from './controllers/business-partner-portal-get-business-partners-legal-entities.controller.js';
import { BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesController } from './controllers/business-partner-portal-paginate-business-partners-legal-entities.controller.js';
import { BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdController } from './controllers/business-partner-portal-update-business-partner-legal-entity-by-id.controller.js';
import { BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesController } from './controllers/business-partner-portal-update-business-partners-legal-entities.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateBusinessPartnerLegalEntityResolver } from './resolvers/business-partner-portal-create-business-partner-legal-entity.resolver.js';
import { BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesResolver } from './resolvers/business-partner-portal-create-business-partners-legal-entities.resolver.js';
import { BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdResolver } from './resolvers/business-partner-portal-delete-business-partner-legal-entity-by-id.resolver.js';
import { BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesResolver } from './resolvers/business-partner-portal-delete-business-partners-legal-entities.resolver.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdResolver } from './resolvers/business-partner-portal-find-business-partner-legal-entity-by-id.resolver.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityResolver } from './resolvers/business-partner-portal-find-business-partner-legal-entity.resolver.js';
import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesResolver } from './resolvers/business-partner-portal-get-business-partners-legal-entities.resolver.js';
import { BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesResolver } from './resolvers/business-partner-portal-paginate-business-partners-legal-entities.resolver.js';
import { BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdResolver } from './resolvers/business-partner-portal-update-business-partner-legal-entity-by-id.resolver.js';
import { BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesResolver } from './resolvers/business-partner-portal-update-business-partners-legal-entities.resolver.js';

export const BusinessPartnerPortalBusinessPartnerLegalEntityApiControllers = [
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityController,
  BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesController,
  BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesController,
  BusinessPartnerPortalGetBusinessPartnersLegalEntitiesController,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdController,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityController,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdController,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesController,
  BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdController,
  BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesController,
];

export const BusinessPartnerPortalBusinessPartnerLegalEntityApiResolvers = [
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityResolver,
  BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesResolver,
  BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesResolver,
  BusinessPartnerPortalGetBusinessPartnersLegalEntitiesResolver,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdResolver,
  BusinessPartnerPortalFindBusinessPartnerLegalEntityResolver,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdResolver,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesResolver,
  BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdResolver,
  BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesResolver,
];
