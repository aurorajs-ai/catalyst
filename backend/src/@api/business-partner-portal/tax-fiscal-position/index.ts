/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateTaxFiscalPositionDto } from './dto/business-partner-portal-create-tax-fiscal-position.dto.js';
export { BusinessPartnerPortalTaxFiscalPositionDto } from './dto/business-partner-portal-tax-fiscal-position.dto.js';
export { BusinessPartnerPortalUpdateTaxFiscalPositionByIdDto } from './dto/business-partner-portal-update-tax-fiscal-position-by-id.dto.js';
export { BusinessPartnerPortalUpdateTaxesFiscalPositionsDto } from './dto/business-partner-portal-update-taxes-fiscal-positions.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateTaxesFiscalPositionsController,
  BusinessPartnerPortalCreateTaxFiscalPositionController,
  BusinessPartnerPortalDeleteTaxesFiscalPositionsController,
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdController,
  BusinessPartnerPortalFindTaxFiscalPositionByIdController,
  BusinessPartnerPortalFindTaxFiscalPositionController,
  BusinessPartnerPortalGetTaxesFiscalPositionsController,
  BusinessPartnerPortalPaginateTaxesFiscalPositionsController,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsController,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateTaxesFiscalPositionsResolver,
  BusinessPartnerPortalCreateTaxFiscalPositionResolver,
  BusinessPartnerPortalDeleteTaxesFiscalPositionsResolver,
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdResolver,
  BusinessPartnerPortalFindTaxFiscalPositionByIdResolver,
  BusinessPartnerPortalFindTaxFiscalPositionResolver,
  BusinessPartnerPortalGetTaxesFiscalPositionsResolver,
  BusinessPartnerPortalPaginateTaxesFiscalPositionsResolver,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsResolver,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateTaxFiscalPositionController } from './controllers/business-partner-portal-create-tax-fiscal-position.controller.js';
import { BusinessPartnerPortalCreateTaxesFiscalPositionsController } from './controllers/business-partner-portal-create-taxes-fiscal-positions.controller.js';
import { BusinessPartnerPortalDeleteTaxFiscalPositionByIdController } from './controllers/business-partner-portal-delete-tax-fiscal-position-by-id.controller.js';
import { BusinessPartnerPortalDeleteTaxesFiscalPositionsController } from './controllers/business-partner-portal-delete-taxes-fiscal-positions.controller.js';
import { BusinessPartnerPortalFindTaxFiscalPositionByIdController } from './controllers/business-partner-portal-find-tax-fiscal-position-by-id.controller.js';
import { BusinessPartnerPortalFindTaxFiscalPositionController } from './controllers/business-partner-portal-find-tax-fiscal-position.controller.js';
import { BusinessPartnerPortalGetTaxesFiscalPositionsController } from './controllers/business-partner-portal-get-taxes-fiscal-positions.controller.js';
import { BusinessPartnerPortalPaginateTaxesFiscalPositionsController } from './controllers/business-partner-portal-paginate-taxes-fiscal-positions.controller.js';
import { BusinessPartnerPortalUpdateTaxFiscalPositionByIdController } from './controllers/business-partner-portal-update-tax-fiscal-position-by-id.controller.js';
import { BusinessPartnerPortalUpdateTaxesFiscalPositionsController } from './controllers/business-partner-portal-update-taxes-fiscal-positions.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateTaxFiscalPositionResolver } from './resolvers/business-partner-portal-create-tax-fiscal-position.resolver.js';
import { BusinessPartnerPortalCreateTaxesFiscalPositionsResolver } from './resolvers/business-partner-portal-create-taxes-fiscal-positions.resolver.js';
import { BusinessPartnerPortalDeleteTaxFiscalPositionByIdResolver } from './resolvers/business-partner-portal-delete-tax-fiscal-position-by-id.resolver.js';
import { BusinessPartnerPortalDeleteTaxesFiscalPositionsResolver } from './resolvers/business-partner-portal-delete-taxes-fiscal-positions.resolver.js';
import { BusinessPartnerPortalFindTaxFiscalPositionByIdResolver } from './resolvers/business-partner-portal-find-tax-fiscal-position-by-id.resolver.js';
import { BusinessPartnerPortalFindTaxFiscalPositionResolver } from './resolvers/business-partner-portal-find-tax-fiscal-position.resolver.js';
import { BusinessPartnerPortalGetTaxesFiscalPositionsResolver } from './resolvers/business-partner-portal-get-taxes-fiscal-positions.resolver.js';
import { BusinessPartnerPortalPaginateTaxesFiscalPositionsResolver } from './resolvers/business-partner-portal-paginate-taxes-fiscal-positions.resolver.js';
import { BusinessPartnerPortalUpdateTaxFiscalPositionByIdResolver } from './resolvers/business-partner-portal-update-tax-fiscal-position-by-id.resolver.js';
import { BusinessPartnerPortalUpdateTaxesFiscalPositionsResolver } from './resolvers/business-partner-portal-update-taxes-fiscal-positions.resolver.js';

export const BusinessPartnerPortalTaxFiscalPositionApiControllers = [
  BusinessPartnerPortalCreateTaxFiscalPositionController,
  BusinessPartnerPortalCreateTaxesFiscalPositionsController,
  BusinessPartnerPortalPaginateTaxesFiscalPositionsController,
  BusinessPartnerPortalGetTaxesFiscalPositionsController,
  BusinessPartnerPortalFindTaxFiscalPositionByIdController,
  BusinessPartnerPortalFindTaxFiscalPositionController,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdController,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsController,
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdController,
  BusinessPartnerPortalDeleteTaxesFiscalPositionsController,
];

export const BusinessPartnerPortalTaxFiscalPositionApiResolvers = [
  BusinessPartnerPortalCreateTaxFiscalPositionResolver,
  BusinessPartnerPortalCreateTaxesFiscalPositionsResolver,
  BusinessPartnerPortalPaginateTaxesFiscalPositionsResolver,
  BusinessPartnerPortalGetTaxesFiscalPositionsResolver,
  BusinessPartnerPortalFindTaxFiscalPositionByIdResolver,
  BusinessPartnerPortalFindTaxFiscalPositionResolver,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdResolver,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsResolver,
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdResolver,
  BusinessPartnerPortalDeleteTaxesFiscalPositionsResolver,
];
