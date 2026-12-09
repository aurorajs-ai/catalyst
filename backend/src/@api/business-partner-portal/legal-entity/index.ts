/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateLegalEntityDto } from './dto/business-partner-portal-create-legal-entity.dto.js';
export { BusinessPartnerPortalLegalEntityDto } from './dto/business-partner-portal-legal-entity.dto.js';
export { BusinessPartnerPortalUpdateLegalEntitiesDto } from './dto/business-partner-portal-update-legal-entities.dto.js';
export { BusinessPartnerPortalUpdateLegalEntityByIdDto } from './dto/business-partner-portal-update-legal-entity-by-id.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateLegalEntityController,
  BusinessPartnerPortalDeleteLegalEntityByIdController,
  BusinessPartnerPortalFindLegalEntityByIdController,
  BusinessPartnerPortalFindLegalEntityController,
  BusinessPartnerPortalGetArchivingStatusLegalEntityController,
  BusinessPartnerPortalGetLegalEntitiesController,
  BusinessPartnerPortalPaginateLegalEntitiesController,
  BusinessPartnerPortalTestArchiveConnectionLegalEntityController,
  BusinessPartnerPortalTestMailboxConnectionLegalEntityController,
  BusinessPartnerPortalUpdateLegalEntityByIdController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateLegalEntityResolver,
  BusinessPartnerPortalDeleteLegalEntityByIdResolver,
  BusinessPartnerPortalFindLegalEntityByIdResolver,
  BusinessPartnerPortalFindLegalEntityResolver,
  BusinessPartnerPortalGetArchivingStatusLegalEntityResolver,
  BusinessPartnerPortalGetLegalEntitiesResolver,
  BusinessPartnerPortalPaginateLegalEntitiesResolver,
  BusinessPartnerPortalTestArchiveConnectionLegalEntityResolver,
  BusinessPartnerPortalTestMailboxConnectionLegalEntityResolver,
  BusinessPartnerPortalUpdateLegalEntityByIdResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateLegalEntityController } from './controllers/business-partner-portal-create-legal-entity.controller.js';
import { BusinessPartnerPortalDeleteLegalEntityByIdController } from './controllers/business-partner-portal-delete-legal-entity-by-id.controller.js';
import { BusinessPartnerPortalFindLegalEntityByIdController } from './controllers/business-partner-portal-find-legal-entity-by-id.controller.js';
import { BusinessPartnerPortalFindLegalEntityController } from './controllers/business-partner-portal-find-legal-entity.controller.js';
import { BusinessPartnerPortalGetArchivingStatusLegalEntityController } from './controllers/business-partner-portal-get-archiving-status-legal-entity.controller.js';
import { BusinessPartnerPortalGetLegalEntitiesController } from './controllers/business-partner-portal-get-legal-entities.controller.js';
import { BusinessPartnerPortalPaginateLegalEntitiesController } from './controllers/business-partner-portal-paginate-legal-entities.controller.js';
import { BusinessPartnerPortalTestArchiveConnectionLegalEntityController } from './controllers/business-partner-portal-test-archive-connection-legal-entity.controller.js';
import { BusinessPartnerPortalTestMailboxConnectionLegalEntityController } from './controllers/business-partner-portal-test-mailbox-connection-legal-entity.controller.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdController } from './controllers/business-partner-portal-update-legal-entity-by-id.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateLegalEntityResolver } from './resolvers/business-partner-portal-create-legal-entity.resolver.js';
import { BusinessPartnerPortalDeleteLegalEntityByIdResolver } from './resolvers/business-partner-portal-delete-legal-entity-by-id.resolver.js';
import { BusinessPartnerPortalFindLegalEntityByIdResolver } from './resolvers/business-partner-portal-find-legal-entity-by-id.resolver.js';
import { BusinessPartnerPortalFindLegalEntityResolver } from './resolvers/business-partner-portal-find-legal-entity.resolver.js';
import { BusinessPartnerPortalGetArchivingStatusLegalEntityResolver } from './resolvers/business-partner-portal-get-archiving-status-legal-entity.resolver.js';
import { BusinessPartnerPortalGetLegalEntitiesResolver } from './resolvers/business-partner-portal-get-legal-entities.resolver.js';
import { BusinessPartnerPortalPaginateLegalEntitiesResolver } from './resolvers/business-partner-portal-paginate-legal-entities.resolver.js';
import { BusinessPartnerPortalTestArchiveConnectionLegalEntityResolver } from './resolvers/business-partner-portal-test-archive-connection-legal-entity.resolver.js';
import { BusinessPartnerPortalTestMailboxConnectionLegalEntityResolver } from './resolvers/business-partner-portal-test-mailbox-connection-legal-entity.resolver.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdResolver } from './resolvers/business-partner-portal-update-legal-entity-by-id.resolver.js';

export const BusinessPartnerPortalLegalEntityApiControllers = [
  BusinessPartnerPortalCreateLegalEntityController,
  BusinessPartnerPortalPaginateLegalEntitiesController,
  BusinessPartnerPortalGetLegalEntitiesController,
  BusinessPartnerPortalFindLegalEntityByIdController,
  BusinessPartnerPortalFindLegalEntityController,
  BusinessPartnerPortalUpdateLegalEntityByIdController,
  BusinessPartnerPortalDeleteLegalEntityByIdController,
  BusinessPartnerPortalTestMailboxConnectionLegalEntityController,
  BusinessPartnerPortalTestArchiveConnectionLegalEntityController,
  BusinessPartnerPortalGetArchivingStatusLegalEntityController,
];

export const BusinessPartnerPortalLegalEntityApiResolvers = [
  BusinessPartnerPortalCreateLegalEntityResolver,
  BusinessPartnerPortalPaginateLegalEntitiesResolver,
  BusinessPartnerPortalGetLegalEntitiesResolver,
  BusinessPartnerPortalFindLegalEntityByIdResolver,
  BusinessPartnerPortalFindLegalEntityResolver,
  BusinessPartnerPortalUpdateLegalEntityByIdResolver,
  BusinessPartnerPortalDeleteLegalEntityByIdResolver,
  BusinessPartnerPortalTestMailboxConnectionLegalEntityResolver,
  BusinessPartnerPortalTestArchiveConnectionLegalEntityResolver,
  BusinessPartnerPortalGetArchivingStatusLegalEntityResolver,
];
