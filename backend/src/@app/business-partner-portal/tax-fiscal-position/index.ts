/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { BusinessPartnerPortalDrizzleTaxFiscalPositionRepository } from './infrastructure/drizzle/business-partner-portal-drizzle-tax-fiscal-position.repository.js';
export { businessPartnerPortalTaxFiscalPositionTable } from './infrastructure/drizzle/business-partner-portal-drizzle-tax-fiscal-position.schema.js';

// 3 - import services
import { BusinessPartnerPortalCreateTaxFiscalPositionService } from './application/create/business-partner-portal-create-tax-fiscal-position.service.js';
import { BusinessPartnerPortalCreateTaxesFiscalPositionsService } from './application/create/business-partner-portal-create-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalDeleteTaxFiscalPositionByIdService } from './application/delete/business-partner-portal-delete-tax-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalDeleteTaxesFiscalPositionsService } from './application/delete/business-partner-portal-delete-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalFindTaxFiscalPositionByIdService } from './application/find/business-partner-portal-find-tax-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalFindTaxFiscalPositionService } from './application/find/business-partner-portal-find-tax-fiscal-position.service.js';
import { BusinessPartnerPortalGetTaxesFiscalPositionsService } from './application/get/business-partner-portal-get-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalPaginateTaxesFiscalPositionsService } from './application/paginate/business-partner-portal-paginate-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalUpdateTaxFiscalPositionByIdService } from './application/update/business-partner-portal-update-tax-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalUpdateTaxesFiscalPositionsService } from './application/update/business-partner-portal-update-taxes-fiscal-positions.service.js';

// 4 - import handlers
import { BusinessPartnerPortalCreateTaxFiscalPositionHandler } from './application/create/business-partner-portal-create-tax-fiscal-position.handler.js';
import { BusinessPartnerPortalCreateTaxesFiscalPositionsHandler } from './application/create/business-partner-portal-create-taxes-fiscal-positions.handler.js';
import { BusinessPartnerPortalDeleteTaxFiscalPositionByIdHandler } from './application/delete/business-partner-portal-delete-tax-fiscal-position-by-id.handler.js';
import { BusinessPartnerPortalDeleteTaxesFiscalPositionsHandler } from './application/delete/business-partner-portal-delete-taxes-fiscal-positions.handler.js';
import { BusinessPartnerPortalFindTaxFiscalPositionByIdHandler } from './application/find/business-partner-portal-find-tax-fiscal-position-by-id.handler.js';
import { BusinessPartnerPortalFindTaxFiscalPositionHandler } from './application/find/business-partner-portal-find-tax-fiscal-position.handler.js';
import { BusinessPartnerPortalGetTaxesFiscalPositionsHandler } from './application/get/business-partner-portal-get-taxes-fiscal-positions.handler.js';
import { BusinessPartnerPortalPaginateTaxesFiscalPositionsHandler } from './application/paginate/business-partner-portal-paginate-taxes-fiscal-positions.handler.js';
import { BusinessPartnerPortalUpdateTaxFiscalPositionByIdHandler } from './application/update/business-partner-portal-update-tax-fiscal-position-by-id.handler.js';
import { BusinessPartnerPortalUpdateTaxesFiscalPositionsHandler } from './application/update/business-partner-portal-update-taxes-fiscal-positions.handler.js';

// 5 - export services
export {
  BusinessPartnerPortalCreateTaxesFiscalPositionsService,
  BusinessPartnerPortalCreateTaxFiscalPositionService,
  BusinessPartnerPortalDeleteTaxesFiscalPositionsService,
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdService,
  BusinessPartnerPortalFindTaxFiscalPositionByIdService,
  BusinessPartnerPortalFindTaxFiscalPositionService,
  BusinessPartnerPortalGetTaxesFiscalPositionsService,
  BusinessPartnerPortalPaginateTaxesFiscalPositionsService,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsService,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdService,
};

// 6 - export handlers
export {
  BusinessPartnerPortalCreateTaxesFiscalPositionsHandler,
  BusinessPartnerPortalCreateTaxFiscalPositionHandler,
  BusinessPartnerPortalDeleteTaxesFiscalPositionsHandler,
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdHandler,
  BusinessPartnerPortalFindTaxFiscalPositionByIdHandler,
  BusinessPartnerPortalFindTaxFiscalPositionHandler,
  BusinessPartnerPortalGetTaxesFiscalPositionsHandler,
  BusinessPartnerPortalPaginateTaxesFiscalPositionsHandler,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsHandler,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdHandler,
};

export const BusinessPartnerPortalTaxFiscalPositionHandlers = [
  BusinessPartnerPortalCreateTaxFiscalPositionHandler,
  BusinessPartnerPortalCreateTaxesFiscalPositionsHandler,
  BusinessPartnerPortalPaginateTaxesFiscalPositionsHandler,
  BusinessPartnerPortalGetTaxesFiscalPositionsHandler,
  BusinessPartnerPortalFindTaxFiscalPositionByIdHandler,
  BusinessPartnerPortalFindTaxFiscalPositionHandler,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdHandler,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsHandler,
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdHandler,
  BusinessPartnerPortalDeleteTaxesFiscalPositionsHandler,
];

export const BusinessPartnerPortalTaxFiscalPositionServices = [
  BusinessPartnerPortalCreateTaxFiscalPositionService,
  BusinessPartnerPortalCreateTaxesFiscalPositionsService,
  BusinessPartnerPortalPaginateTaxesFiscalPositionsService,
  BusinessPartnerPortalGetTaxesFiscalPositionsService,
  BusinessPartnerPortalFindTaxFiscalPositionService,
  BusinessPartnerPortalFindTaxFiscalPositionByIdService,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdService,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsService,
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdService,
  BusinessPartnerPortalDeleteTaxesFiscalPositionsService,
];
