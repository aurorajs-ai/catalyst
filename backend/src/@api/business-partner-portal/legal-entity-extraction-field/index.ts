/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateLegalEntityExtractionFieldDto } from './dto/business-partner-portal-create-legal-entity-extraction-field.dto.js';
export { BusinessPartnerPortalLegalEntityExtractionFieldDto } from './dto/business-partner-portal-legal-entity-extraction-field.dto.js';
export { BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdDto } from './dto/business-partner-portal-update-legal-entity-extraction-field-by-id.dto.js';
export { BusinessPartnerPortalUpdateLegalEntityExtractionFieldsDto } from './dto/business-partner-portal-update-legal-entity-extraction-fields.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateLegalEntityExtractionFieldController,
  BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdController,
  BusinessPartnerPortalFindLegalEntityExtractionFieldByIdController,
  BusinessPartnerPortalFindLegalEntityExtractionFieldController,
  BusinessPartnerPortalGetLegalEntityExtractionFieldsController,
  BusinessPartnerPortalPaginateLegalEntityExtractionFieldsController,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdController,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateLegalEntityExtractionFieldResolver,
  BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdResolver,
  BusinessPartnerPortalFindLegalEntityExtractionFieldByIdResolver,
  BusinessPartnerPortalFindLegalEntityExtractionFieldResolver,
  BusinessPartnerPortalGetLegalEntityExtractionFieldsResolver,
  BusinessPartnerPortalPaginateLegalEntityExtractionFieldsResolver,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdResolver,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateLegalEntityExtractionFieldController } from './controllers/business-partner-portal-create-legal-entity-extraction-field.controller.js';
import { BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdController } from './controllers/business-partner-portal-delete-legal-entity-extraction-field-by-id.controller.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldByIdController } from './controllers/business-partner-portal-find-legal-entity-extraction-field-by-id.controller.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldController } from './controllers/business-partner-portal-find-legal-entity-extraction-field.controller.js';
import { BusinessPartnerPortalGetLegalEntityExtractionFieldsController } from './controllers/business-partner-portal-get-legal-entity-extraction-fields.controller.js';
import { BusinessPartnerPortalPaginateLegalEntityExtractionFieldsController } from './controllers/business-partner-portal-paginate-legal-entity-extraction-fields.controller.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdController } from './controllers/business-partner-portal-update-legal-entity-extraction-field-by-id.controller.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldsController } from './controllers/business-partner-portal-update-legal-entity-extraction-fields.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateLegalEntityExtractionFieldResolver } from './resolvers/business-partner-portal-create-legal-entity-extraction-field.resolver.js';
import { BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdResolver } from './resolvers/business-partner-portal-delete-legal-entity-extraction-field-by-id.resolver.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldByIdResolver } from './resolvers/business-partner-portal-find-legal-entity-extraction-field-by-id.resolver.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldResolver } from './resolvers/business-partner-portal-find-legal-entity-extraction-field.resolver.js';
import { BusinessPartnerPortalGetLegalEntityExtractionFieldsResolver } from './resolvers/business-partner-portal-get-legal-entity-extraction-fields.resolver.js';
import { BusinessPartnerPortalPaginateLegalEntityExtractionFieldsResolver } from './resolvers/business-partner-portal-paginate-legal-entity-extraction-fields.resolver.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdResolver } from './resolvers/business-partner-portal-update-legal-entity-extraction-field-by-id.resolver.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldsResolver } from './resolvers/business-partner-portal-update-legal-entity-extraction-fields.resolver.js';

export const BusinessPartnerPortalLegalEntityExtractionFieldApiControllers = [
  BusinessPartnerPortalCreateLegalEntityExtractionFieldController,
  BusinessPartnerPortalPaginateLegalEntityExtractionFieldsController,
  BusinessPartnerPortalGetLegalEntityExtractionFieldsController,
  BusinessPartnerPortalFindLegalEntityExtractionFieldByIdController,
  BusinessPartnerPortalFindLegalEntityExtractionFieldController,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdController,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsController,
  BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdController,
];

export const BusinessPartnerPortalLegalEntityExtractionFieldApiResolvers = [
  BusinessPartnerPortalCreateLegalEntityExtractionFieldResolver,
  BusinessPartnerPortalPaginateLegalEntityExtractionFieldsResolver,
  BusinessPartnerPortalGetLegalEntityExtractionFieldsResolver,
  BusinessPartnerPortalFindLegalEntityExtractionFieldByIdResolver,
  BusinessPartnerPortalFindLegalEntityExtractionFieldResolver,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdResolver,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsResolver,
  BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdResolver,
];
