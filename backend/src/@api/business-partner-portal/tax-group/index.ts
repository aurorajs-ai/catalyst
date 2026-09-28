/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateTaxGroupDto } from './dto/business-partner-portal-create-tax-group.dto.js';
export { BusinessPartnerPortalTaxGroupDto } from './dto/business-partner-portal-tax-group.dto.js';
export { BusinessPartnerPortalUpdateTaxGroupByIdDto } from './dto/business-partner-portal-update-tax-group-by-id.dto.js';
export { BusinessPartnerPortalUpdateTaxGroupsDto } from './dto/business-partner-portal-update-tax-groups.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateTaxGroupController,
  BusinessPartnerPortalDeleteTaxGroupByIdController,
  BusinessPartnerPortalDeleteTaxGroupsController,
  BusinessPartnerPortalFindTaxGroupByIdController,
  BusinessPartnerPortalFindTaxGroupController,
  BusinessPartnerPortalGetTaxGroupsController,
  BusinessPartnerPortalPaginateTaxGroupsController,
  BusinessPartnerPortalUpdateTaxGroupByIdController,
  BusinessPartnerPortalUpdateTaxGroupsController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateTaxGroupResolver,
  BusinessPartnerPortalDeleteTaxGroupByIdResolver,
  BusinessPartnerPortalDeleteTaxGroupsResolver,
  BusinessPartnerPortalFindTaxGroupByIdResolver,
  BusinessPartnerPortalFindTaxGroupResolver,
  BusinessPartnerPortalGetTaxGroupsResolver,
  BusinessPartnerPortalPaginateTaxGroupsResolver,
  BusinessPartnerPortalUpdateTaxGroupByIdResolver,
  BusinessPartnerPortalUpdateTaxGroupsResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateTaxGroupController } from './controllers/business-partner-portal-create-tax-group.controller.js';
import { BusinessPartnerPortalDeleteTaxGroupByIdController } from './controllers/business-partner-portal-delete-tax-group-by-id.controller.js';
import { BusinessPartnerPortalDeleteTaxGroupsController } from './controllers/business-partner-portal-delete-tax-groups.controller.js';
import { BusinessPartnerPortalFindTaxGroupByIdController } from './controllers/business-partner-portal-find-tax-group-by-id.controller.js';
import { BusinessPartnerPortalFindTaxGroupController } from './controllers/business-partner-portal-find-tax-group.controller.js';
import { BusinessPartnerPortalGetTaxGroupsController } from './controllers/business-partner-portal-get-tax-groups.controller.js';
import { BusinessPartnerPortalPaginateTaxGroupsController } from './controllers/business-partner-portal-paginate-tax-groups.controller.js';
import { BusinessPartnerPortalUpdateTaxGroupByIdController } from './controllers/business-partner-portal-update-tax-group-by-id.controller.js';
import { BusinessPartnerPortalUpdateTaxGroupsController } from './controllers/business-partner-portal-update-tax-groups.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateTaxGroupResolver } from './resolvers/business-partner-portal-create-tax-group.resolver.js';
import { BusinessPartnerPortalDeleteTaxGroupByIdResolver } from './resolvers/business-partner-portal-delete-tax-group-by-id.resolver.js';
import { BusinessPartnerPortalDeleteTaxGroupsResolver } from './resolvers/business-partner-portal-delete-tax-groups.resolver.js';
import { BusinessPartnerPortalFindTaxGroupByIdResolver } from './resolvers/business-partner-portal-find-tax-group-by-id.resolver.js';
import { BusinessPartnerPortalFindTaxGroupResolver } from './resolvers/business-partner-portal-find-tax-group.resolver.js';
import { BusinessPartnerPortalGetTaxGroupsResolver } from './resolvers/business-partner-portal-get-tax-groups.resolver.js';
import { BusinessPartnerPortalPaginateTaxGroupsResolver } from './resolvers/business-partner-portal-paginate-tax-groups.resolver.js';
import { BusinessPartnerPortalUpdateTaxGroupByIdResolver } from './resolvers/business-partner-portal-update-tax-group-by-id.resolver.js';
import { BusinessPartnerPortalUpdateTaxGroupsResolver } from './resolvers/business-partner-portal-update-tax-groups.resolver.js';

export const BusinessPartnerPortalTaxGroupApiControllers = [
  BusinessPartnerPortalCreateTaxGroupController,
  BusinessPartnerPortalPaginateTaxGroupsController,
  BusinessPartnerPortalGetTaxGroupsController,
  BusinessPartnerPortalFindTaxGroupByIdController,
  BusinessPartnerPortalFindTaxGroupController,
  BusinessPartnerPortalUpdateTaxGroupByIdController,
  BusinessPartnerPortalUpdateTaxGroupsController,
  BusinessPartnerPortalDeleteTaxGroupByIdController,
  BusinessPartnerPortalDeleteTaxGroupsController,
];

export const BusinessPartnerPortalTaxGroupApiResolvers = [
  BusinessPartnerPortalCreateTaxGroupResolver,
  BusinessPartnerPortalPaginateTaxGroupsResolver,
  BusinessPartnerPortalGetTaxGroupsResolver,
  BusinessPartnerPortalFindTaxGroupByIdResolver,
  BusinessPartnerPortalFindTaxGroupResolver,
  BusinessPartnerPortalUpdateTaxGroupByIdResolver,
  BusinessPartnerPortalUpdateTaxGroupsResolver,
  BusinessPartnerPortalDeleteTaxGroupByIdResolver,
  BusinessPartnerPortalDeleteTaxGroupsResolver,
];
