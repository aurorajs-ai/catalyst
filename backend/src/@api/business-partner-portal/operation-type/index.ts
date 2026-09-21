/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateOperationTypeDto } from './dto/business-partner-portal-create-operation-type.dto.js';
export { BusinessPartnerPortalOperationTypeDto } from './dto/business-partner-portal-operation-type.dto.js';
export { BusinessPartnerPortalUpdateOperationTypeByIdDto } from './dto/business-partner-portal-update-operation-type-by-id.dto.js';
export { BusinessPartnerPortalUpdateOperationTypesDto } from './dto/business-partner-portal-update-operation-types.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateOperationTypeController,
  BusinessPartnerPortalDeleteOperationTypeByIdController,
  BusinessPartnerPortalDeleteOperationTypesController,
  BusinessPartnerPortalFindOperationTypeByIdController,
  BusinessPartnerPortalFindOperationTypeController,
  BusinessPartnerPortalGetOperationTypesController,
  BusinessPartnerPortalPaginateOperationTypesController,
  BusinessPartnerPortalUpdateOperationTypeByIdController,
  BusinessPartnerPortalUpdateOperationTypesController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateOperationTypeResolver,
  BusinessPartnerPortalDeleteOperationTypeByIdResolver,
  BusinessPartnerPortalDeleteOperationTypesResolver,
  BusinessPartnerPortalFindOperationTypeByIdResolver,
  BusinessPartnerPortalFindOperationTypeResolver,
  BusinessPartnerPortalGetOperationTypesResolver,
  BusinessPartnerPortalPaginateOperationTypesResolver,
  BusinessPartnerPortalUpdateOperationTypeByIdResolver,
  BusinessPartnerPortalUpdateOperationTypesResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateOperationTypeController } from './controllers/business-partner-portal-create-operation-type.controller.js';
import { BusinessPartnerPortalDeleteOperationTypeByIdController } from './controllers/business-partner-portal-delete-operation-type-by-id.controller.js';
import { BusinessPartnerPortalDeleteOperationTypesController } from './controllers/business-partner-portal-delete-operation-types.controller.js';
import { BusinessPartnerPortalFindOperationTypeByIdController } from './controllers/business-partner-portal-find-operation-type-by-id.controller.js';
import { BusinessPartnerPortalFindOperationTypeController } from './controllers/business-partner-portal-find-operation-type.controller.js';
import { BusinessPartnerPortalGetOperationTypesController } from './controllers/business-partner-portal-get-operation-types.controller.js';
import { BusinessPartnerPortalPaginateOperationTypesController } from './controllers/business-partner-portal-paginate-operation-types.controller.js';
import { BusinessPartnerPortalUpdateOperationTypeByIdController } from './controllers/business-partner-portal-update-operation-type-by-id.controller.js';
import { BusinessPartnerPortalUpdateOperationTypesController } from './controllers/business-partner-portal-update-operation-types.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateOperationTypeResolver } from './resolvers/business-partner-portal-create-operation-type.resolver.js';
import { BusinessPartnerPortalDeleteOperationTypeByIdResolver } from './resolvers/business-partner-portal-delete-operation-type-by-id.resolver.js';
import { BusinessPartnerPortalDeleteOperationTypesResolver } from './resolvers/business-partner-portal-delete-operation-types.resolver.js';
import { BusinessPartnerPortalFindOperationTypeByIdResolver } from './resolvers/business-partner-portal-find-operation-type-by-id.resolver.js';
import { BusinessPartnerPortalFindOperationTypeResolver } from './resolvers/business-partner-portal-find-operation-type.resolver.js';
import { BusinessPartnerPortalGetOperationTypesResolver } from './resolvers/business-partner-portal-get-operation-types.resolver.js';
import { BusinessPartnerPortalPaginateOperationTypesResolver } from './resolvers/business-partner-portal-paginate-operation-types.resolver.js';
import { BusinessPartnerPortalUpdateOperationTypeByIdResolver } from './resolvers/business-partner-portal-update-operation-type-by-id.resolver.js';
import { BusinessPartnerPortalUpdateOperationTypesResolver } from './resolvers/business-partner-portal-update-operation-types.resolver.js';

export const BusinessPartnerPortalOperationTypeApiControllers = [
  BusinessPartnerPortalCreateOperationTypeController,
  BusinessPartnerPortalPaginateOperationTypesController,
  BusinessPartnerPortalGetOperationTypesController,
  BusinessPartnerPortalFindOperationTypeByIdController,
  BusinessPartnerPortalFindOperationTypeController,
  BusinessPartnerPortalUpdateOperationTypeByIdController,
  BusinessPartnerPortalUpdateOperationTypesController,
  BusinessPartnerPortalDeleteOperationTypeByIdController,
  BusinessPartnerPortalDeleteOperationTypesController,
];

export const BusinessPartnerPortalOperationTypeApiResolvers = [
  BusinessPartnerPortalCreateOperationTypeResolver,
  BusinessPartnerPortalPaginateOperationTypesResolver,
  BusinessPartnerPortalGetOperationTypesResolver,
  BusinessPartnerPortalFindOperationTypeByIdResolver,
  BusinessPartnerPortalFindOperationTypeResolver,
  BusinessPartnerPortalUpdateOperationTypeByIdResolver,
  BusinessPartnerPortalUpdateOperationTypesResolver,
  BusinessPartnerPortalDeleteOperationTypeByIdResolver,
  BusinessPartnerPortalDeleteOperationTypesResolver,
];
