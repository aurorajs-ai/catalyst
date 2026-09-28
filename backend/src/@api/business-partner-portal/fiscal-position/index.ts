/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateFiscalPositionDto } from './dto/business-partner-portal-create-fiscal-position.dto.js';
export { BusinessPartnerPortalFiscalPositionDto } from './dto/business-partner-portal-fiscal-position.dto.js';
export { BusinessPartnerPortalUpdateFiscalPositionByIdDto } from './dto/business-partner-portal-update-fiscal-position-by-id.dto.js';
export { BusinessPartnerPortalUpdateFiscalPositionsDto } from './dto/business-partner-portal-update-fiscal-positions.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateFiscalPositionController,
  BusinessPartnerPortalDeleteFiscalPositionByIdController,
  BusinessPartnerPortalDeleteFiscalPositionsController,
  BusinessPartnerPortalFindFiscalPositionByIdController,
  BusinessPartnerPortalFindFiscalPositionController,
  BusinessPartnerPortalGetFiscalPositionsController,
  BusinessPartnerPortalPaginateFiscalPositionsController,
  BusinessPartnerPortalUpdateFiscalPositionByIdController,
  BusinessPartnerPortalUpdateFiscalPositionsController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateFiscalPositionResolver,
  BusinessPartnerPortalDeleteFiscalPositionByIdResolver,
  BusinessPartnerPortalDeleteFiscalPositionsResolver,
  BusinessPartnerPortalFindFiscalPositionByIdResolver,
  BusinessPartnerPortalFindFiscalPositionResolver,
  BusinessPartnerPortalGetFiscalPositionsResolver,
  BusinessPartnerPortalPaginateFiscalPositionsResolver,
  BusinessPartnerPortalUpdateFiscalPositionByIdResolver,
  BusinessPartnerPortalUpdateFiscalPositionsResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateFiscalPositionController } from './controllers/business-partner-portal-create-fiscal-position.controller.js';
import { BusinessPartnerPortalDeleteFiscalPositionByIdController } from './controllers/business-partner-portal-delete-fiscal-position-by-id.controller.js';
import { BusinessPartnerPortalDeleteFiscalPositionsController } from './controllers/business-partner-portal-delete-fiscal-positions.controller.js';
import { BusinessPartnerPortalFindFiscalPositionByIdController } from './controllers/business-partner-portal-find-fiscal-position-by-id.controller.js';
import { BusinessPartnerPortalFindFiscalPositionController } from './controllers/business-partner-portal-find-fiscal-position.controller.js';
import { BusinessPartnerPortalGetFiscalPositionsController } from './controllers/business-partner-portal-get-fiscal-positions.controller.js';
import { BusinessPartnerPortalPaginateFiscalPositionsController } from './controllers/business-partner-portal-paginate-fiscal-positions.controller.js';
import { BusinessPartnerPortalUpdateFiscalPositionByIdController } from './controllers/business-partner-portal-update-fiscal-position-by-id.controller.js';
import { BusinessPartnerPortalUpdateFiscalPositionsController } from './controllers/business-partner-portal-update-fiscal-positions.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateFiscalPositionResolver } from './resolvers/business-partner-portal-create-fiscal-position.resolver.js';
import { BusinessPartnerPortalDeleteFiscalPositionByIdResolver } from './resolvers/business-partner-portal-delete-fiscal-position-by-id.resolver.js';
import { BusinessPartnerPortalDeleteFiscalPositionsResolver } from './resolvers/business-partner-portal-delete-fiscal-positions.resolver.js';
import { BusinessPartnerPortalFindFiscalPositionByIdResolver } from './resolvers/business-partner-portal-find-fiscal-position-by-id.resolver.js';
import { BusinessPartnerPortalFindFiscalPositionResolver } from './resolvers/business-partner-portal-find-fiscal-position.resolver.js';
import { BusinessPartnerPortalGetFiscalPositionsResolver } from './resolvers/business-partner-portal-get-fiscal-positions.resolver.js';
import { BusinessPartnerPortalPaginateFiscalPositionsResolver } from './resolvers/business-partner-portal-paginate-fiscal-positions.resolver.js';
import { BusinessPartnerPortalUpdateFiscalPositionByIdResolver } from './resolvers/business-partner-portal-update-fiscal-position-by-id.resolver.js';
import { BusinessPartnerPortalUpdateFiscalPositionsResolver } from './resolvers/business-partner-portal-update-fiscal-positions.resolver.js';

export const BusinessPartnerPortalFiscalPositionApiControllers = [
  BusinessPartnerPortalCreateFiscalPositionController,
  BusinessPartnerPortalPaginateFiscalPositionsController,
  BusinessPartnerPortalGetFiscalPositionsController,
  BusinessPartnerPortalFindFiscalPositionByIdController,
  BusinessPartnerPortalFindFiscalPositionController,
  BusinessPartnerPortalUpdateFiscalPositionByIdController,
  BusinessPartnerPortalUpdateFiscalPositionsController,
  BusinessPartnerPortalDeleteFiscalPositionByIdController,
  BusinessPartnerPortalDeleteFiscalPositionsController,
];

export const BusinessPartnerPortalFiscalPositionApiResolvers = [
  BusinessPartnerPortalCreateFiscalPositionResolver,
  BusinessPartnerPortalPaginateFiscalPositionsResolver,
  BusinessPartnerPortalGetFiscalPositionsResolver,
  BusinessPartnerPortalFindFiscalPositionByIdResolver,
  BusinessPartnerPortalFindFiscalPositionResolver,
  BusinessPartnerPortalUpdateFiscalPositionByIdResolver,
  BusinessPartnerPortalUpdateFiscalPositionsResolver,
  BusinessPartnerPortalDeleteFiscalPositionByIdResolver,
  BusinessPartnerPortalDeleteFiscalPositionsResolver,
];
