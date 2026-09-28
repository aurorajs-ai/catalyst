/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateTaxDto } from './dto/business-partner-portal-create-tax.dto.js';
export { BusinessPartnerPortalTaxDto } from './dto/business-partner-portal-tax.dto.js';
export { BusinessPartnerPortalUpdateTaxByIdDto } from './dto/business-partner-portal-update-tax-by-id.dto.js';
export { BusinessPartnerPortalUpdateTaxesDto } from './dto/business-partner-portal-update-taxes.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateTaxController,
  BusinessPartnerPortalDeleteTaxByIdController,
  BusinessPartnerPortalDeleteTaxesController,
  BusinessPartnerPortalFindTaxByIdController,
  BusinessPartnerPortalFindTaxController,
  BusinessPartnerPortalGetTaxesController,
  BusinessPartnerPortalPaginateTaxesController,
  BusinessPartnerPortalUpdateTaxByIdController,
  BusinessPartnerPortalUpdateTaxesController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateTaxResolver,
  BusinessPartnerPortalDeleteTaxByIdResolver,
  BusinessPartnerPortalDeleteTaxesResolver,
  BusinessPartnerPortalFindTaxByIdResolver,
  BusinessPartnerPortalFindTaxResolver,
  BusinessPartnerPortalGetTaxesResolver,
  BusinessPartnerPortalPaginateTaxesResolver,
  BusinessPartnerPortalUpdateTaxByIdResolver,
  BusinessPartnerPortalUpdateTaxesResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateTaxController } from './controllers/business-partner-portal-create-tax.controller.js';
import { BusinessPartnerPortalDeleteTaxByIdController } from './controllers/business-partner-portal-delete-tax-by-id.controller.js';
import { BusinessPartnerPortalDeleteTaxesController } from './controllers/business-partner-portal-delete-taxes.controller.js';
import { BusinessPartnerPortalFindTaxByIdController } from './controllers/business-partner-portal-find-tax-by-id.controller.js';
import { BusinessPartnerPortalFindTaxController } from './controllers/business-partner-portal-find-tax.controller.js';
import { BusinessPartnerPortalGetTaxesController } from './controllers/business-partner-portal-get-taxes.controller.js';
import { BusinessPartnerPortalPaginateTaxesController } from './controllers/business-partner-portal-paginate-taxes.controller.js';
import { BusinessPartnerPortalUpdateTaxByIdController } from './controllers/business-partner-portal-update-tax-by-id.controller.js';
import { BusinessPartnerPortalUpdateTaxesController } from './controllers/business-partner-portal-update-taxes.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateTaxResolver } from './resolvers/business-partner-portal-create-tax.resolver.js';
import { BusinessPartnerPortalDeleteTaxByIdResolver } from './resolvers/business-partner-portal-delete-tax-by-id.resolver.js';
import { BusinessPartnerPortalDeleteTaxesResolver } from './resolvers/business-partner-portal-delete-taxes.resolver.js';
import { BusinessPartnerPortalFindTaxByIdResolver } from './resolvers/business-partner-portal-find-tax-by-id.resolver.js';
import { BusinessPartnerPortalFindTaxResolver } from './resolvers/business-partner-portal-find-tax.resolver.js';
import { BusinessPartnerPortalGetTaxesResolver } from './resolvers/business-partner-portal-get-taxes.resolver.js';
import { BusinessPartnerPortalPaginateTaxesResolver } from './resolvers/business-partner-portal-paginate-taxes.resolver.js';
import { BusinessPartnerPortalUpdateTaxByIdResolver } from './resolvers/business-partner-portal-update-tax-by-id.resolver.js';
import { BusinessPartnerPortalUpdateTaxesResolver } from './resolvers/business-partner-portal-update-taxes.resolver.js';

export const BusinessPartnerPortalTaxApiControllers = [
  BusinessPartnerPortalCreateTaxController,
  BusinessPartnerPortalPaginateTaxesController,
  BusinessPartnerPortalGetTaxesController,
  BusinessPartnerPortalFindTaxByIdController,
  BusinessPartnerPortalFindTaxController,
  BusinessPartnerPortalUpdateTaxByIdController,
  BusinessPartnerPortalUpdateTaxesController,
  BusinessPartnerPortalDeleteTaxByIdController,
  BusinessPartnerPortalDeleteTaxesController,
];

export const BusinessPartnerPortalTaxApiResolvers = [
  BusinessPartnerPortalCreateTaxResolver,
  BusinessPartnerPortalPaginateTaxesResolver,
  BusinessPartnerPortalGetTaxesResolver,
  BusinessPartnerPortalFindTaxByIdResolver,
  BusinessPartnerPortalFindTaxResolver,
  BusinessPartnerPortalUpdateTaxByIdResolver,
  BusinessPartnerPortalUpdateTaxesResolver,
  BusinessPartnerPortalDeleteTaxByIdResolver,
  BusinessPartnerPortalDeleteTaxesResolver,
];
