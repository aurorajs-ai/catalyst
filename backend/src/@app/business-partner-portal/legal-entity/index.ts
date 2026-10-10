/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  BusinessPartnerPortalCreateLegalEntityPayload,
  BusinessPartnerPortalUpdateLegalEntitiesPayload,
  BusinessPartnerPortalUpdateLegalEntityByIdPayload,
} from './application/business-partner-portal-legal-entity.payload-types.js';
export { BusinessPartnerPortalDrizzleLegalEntityRepository } from './infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.repository.js';
export { businessPartnerPortalLegalEntityTable } from './infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.js';

// 3 - import services
import { BusinessPartnerPortalCreateLegalEntityService } from './application/create/business-partner-portal-create-legal-entity.service.js';
import { BusinessPartnerPortalDeleteLegalEntityByIdService } from './application/delete/business-partner-portal-delete-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from './application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityService } from './application/find/business-partner-portal-find-legal-entity.service.js';
import { BusinessPartnerPortalGetLegalEntitiesService } from './application/get/business-partner-portal-get-legal-entities.service.js';
import { BusinessPartnerPortalPaginateLegalEntitiesService } from './application/paginate/business-partner-portal-paginate-legal-entities.service.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdService } from './application/update/business-partner-portal-update-legal-entity-by-id.service.js';

// 4 - import handlers
import { BusinessPartnerPortalCreateLegalEntityHandler } from './application/create/business-partner-portal-create-legal-entity.handler.js';
import { BusinessPartnerPortalDeleteLegalEntityByIdHandler } from './application/delete/business-partner-portal-delete-legal-entity-by-id.handler.js';
import { BusinessPartnerPortalFindLegalEntityByIdHandler } from './application/find/business-partner-portal-find-legal-entity-by-id.handler.js';
import { BusinessPartnerPortalFindLegalEntityHandler } from './application/find/business-partner-portal-find-legal-entity.handler.js';
import { BusinessPartnerPortalGetLegalEntitiesHandler } from './application/get/business-partner-portal-get-legal-entities.handler.js';
import { BusinessPartnerPortalPaginateLegalEntitiesHandler } from './application/paginate/business-partner-portal-paginate-legal-entities.handler.js';
import { BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler } from './application/test-mailbox-connection/business-partner-portal-test-mailbox-connection-legal-entity.handler.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdHandler } from './application/update/business-partner-portal-update-legal-entity-by-id.handler.js';

// 5 - export services
export {
  BusinessPartnerPortalCreateLegalEntityService,
  BusinessPartnerPortalDeleteLegalEntityByIdService,
  BusinessPartnerPortalFindLegalEntityByIdService,
  BusinessPartnerPortalFindLegalEntityService,
  BusinessPartnerPortalGetLegalEntitiesService,
  BusinessPartnerPortalPaginateLegalEntitiesService,
  BusinessPartnerPortalUpdateLegalEntityByIdService,
};

// 6 - export handlers
export {
  BusinessPartnerPortalCreateLegalEntityHandler,
  BusinessPartnerPortalDeleteLegalEntityByIdHandler,
  BusinessPartnerPortalFindLegalEntityByIdHandler,
  BusinessPartnerPortalFindLegalEntityHandler,
  BusinessPartnerPortalGetLegalEntitiesHandler,
  BusinessPartnerPortalPaginateLegalEntitiesHandler,
  BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler,
  BusinessPartnerPortalUpdateLegalEntityByIdHandler,
};

export const BusinessPartnerPortalLegalEntityHandlers = [
  BusinessPartnerPortalCreateLegalEntityHandler,
  BusinessPartnerPortalPaginateLegalEntitiesHandler,
  BusinessPartnerPortalGetLegalEntitiesHandler,
  BusinessPartnerPortalFindLegalEntityByIdHandler,
  BusinessPartnerPortalFindLegalEntityHandler,
  BusinessPartnerPortalUpdateLegalEntityByIdHandler,
  BusinessPartnerPortalDeleteLegalEntityByIdHandler,
  BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler,
];

export const BusinessPartnerPortalLegalEntityServices = [
  BusinessPartnerPortalCreateLegalEntityService,
  BusinessPartnerPortalPaginateLegalEntitiesService,
  BusinessPartnerPortalGetLegalEntitiesService,
  BusinessPartnerPortalFindLegalEntityService,
  BusinessPartnerPortalFindLegalEntityByIdService,
  BusinessPartnerPortalUpdateLegalEntityByIdService,
  BusinessPartnerPortalDeleteLegalEntityByIdService,
];
