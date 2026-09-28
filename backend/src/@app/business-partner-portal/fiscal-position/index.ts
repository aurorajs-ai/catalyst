/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { BusinessPartnerPortalDrizzleFiscalPositionRepository } from './infrastructure/drizzle/business-partner-portal-drizzle-fiscal-position.repository.js';
export { businessPartnerPortalFiscalPositionTable } from './infrastructure/drizzle/business-partner-portal-drizzle-fiscal-position.schema.js';

// 3 - import services
import { BusinessPartnerPortalCreateFiscalPositionService } from './application/create/business-partner-portal-create-fiscal-position.service.js';
import { BusinessPartnerPortalDeleteFiscalPositionByIdService } from './application/delete/business-partner-portal-delete-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalDeleteFiscalPositionsService } from './application/delete/business-partner-portal-delete-fiscal-positions.service.js';
import { BusinessPartnerPortalFindFiscalPositionByIdService } from './application/find/business-partner-portal-find-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalFindFiscalPositionService } from './application/find/business-partner-portal-find-fiscal-position.service.js';
import { BusinessPartnerPortalGetFiscalPositionsService } from './application/get/business-partner-portal-get-fiscal-positions.service.js';
import { BusinessPartnerPortalPaginateFiscalPositionsService } from './application/paginate/business-partner-portal-paginate-fiscal-positions.service.js';
import { BusinessPartnerPortalUpdateFiscalPositionByIdService } from './application/update/business-partner-portal-update-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalUpdateFiscalPositionsService } from './application/update/business-partner-portal-update-fiscal-positions.service.js';

// 4 - import handlers
import { BusinessPartnerPortalCreateFiscalPositionHandler } from './application/create/business-partner-portal-create-fiscal-position.handler.js';
import { BusinessPartnerPortalDeleteFiscalPositionByIdHandler } from './application/delete/business-partner-portal-delete-fiscal-position-by-id.handler.js';
import { BusinessPartnerPortalDeleteFiscalPositionsHandler } from './application/delete/business-partner-portal-delete-fiscal-positions.handler.js';
import { BusinessPartnerPortalFindFiscalPositionByIdHandler } from './application/find/business-partner-portal-find-fiscal-position-by-id.handler.js';
import { BusinessPartnerPortalFindFiscalPositionHandler } from './application/find/business-partner-portal-find-fiscal-position.handler.js';
import { BusinessPartnerPortalGetFiscalPositionsHandler } from './application/get/business-partner-portal-get-fiscal-positions.handler.js';
import { BusinessPartnerPortalPaginateFiscalPositionsHandler } from './application/paginate/business-partner-portal-paginate-fiscal-positions.handler.js';
import { BusinessPartnerPortalUpdateFiscalPositionByIdHandler } from './application/update/business-partner-portal-update-fiscal-position-by-id.handler.js';
import { BusinessPartnerPortalUpdateFiscalPositionsHandler } from './application/update/business-partner-portal-update-fiscal-positions.handler.js';

// 5 - export services
export {
  BusinessPartnerPortalCreateFiscalPositionService,
  BusinessPartnerPortalDeleteFiscalPositionByIdService,
  BusinessPartnerPortalDeleteFiscalPositionsService,
  BusinessPartnerPortalFindFiscalPositionByIdService,
  BusinessPartnerPortalFindFiscalPositionService,
  BusinessPartnerPortalGetFiscalPositionsService,
  BusinessPartnerPortalPaginateFiscalPositionsService,
  BusinessPartnerPortalUpdateFiscalPositionByIdService,
  BusinessPartnerPortalUpdateFiscalPositionsService,
};

// 6 - export handlers
export {
  BusinessPartnerPortalCreateFiscalPositionHandler,
  BusinessPartnerPortalDeleteFiscalPositionByIdHandler,
  BusinessPartnerPortalDeleteFiscalPositionsHandler,
  BusinessPartnerPortalFindFiscalPositionByIdHandler,
  BusinessPartnerPortalFindFiscalPositionHandler,
  BusinessPartnerPortalGetFiscalPositionsHandler,
  BusinessPartnerPortalPaginateFiscalPositionsHandler,
  BusinessPartnerPortalUpdateFiscalPositionByIdHandler,
  BusinessPartnerPortalUpdateFiscalPositionsHandler,
};

export const BusinessPartnerPortalFiscalPositionHandlers = [
  BusinessPartnerPortalCreateFiscalPositionHandler,
  BusinessPartnerPortalPaginateFiscalPositionsHandler,
  BusinessPartnerPortalGetFiscalPositionsHandler,
  BusinessPartnerPortalFindFiscalPositionByIdHandler,
  BusinessPartnerPortalFindFiscalPositionHandler,
  BusinessPartnerPortalUpdateFiscalPositionByIdHandler,
  BusinessPartnerPortalUpdateFiscalPositionsHandler,
  BusinessPartnerPortalDeleteFiscalPositionByIdHandler,
  BusinessPartnerPortalDeleteFiscalPositionsHandler,
];

export const BusinessPartnerPortalFiscalPositionServices = [
  BusinessPartnerPortalCreateFiscalPositionService,
  BusinessPartnerPortalPaginateFiscalPositionsService,
  BusinessPartnerPortalGetFiscalPositionsService,
  BusinessPartnerPortalFindFiscalPositionService,
  BusinessPartnerPortalFindFiscalPositionByIdService,
  BusinessPartnerPortalUpdateFiscalPositionByIdService,
  BusinessPartnerPortalUpdateFiscalPositionsService,
  BusinessPartnerPortalDeleteFiscalPositionByIdService,
  BusinessPartnerPortalDeleteFiscalPositionsService,
];
