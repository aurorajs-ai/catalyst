/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { BusinessPartnerPortalDrizzleTaxGroupRepository } from './infrastructure/drizzle/business-partner-portal-drizzle-tax-group.repository.js';
export { businessPartnerPortalTaxGroupTable } from './infrastructure/drizzle/business-partner-portal-drizzle-tax-group.schema.js';

// 3 - import services
import { BusinessPartnerPortalCreateTaxGroupService } from './application/create/business-partner-portal-create-tax-group.service.js';
import { BusinessPartnerPortalDeleteTaxGroupByIdService } from './application/delete/business-partner-portal-delete-tax-group-by-id.service.js';
import { BusinessPartnerPortalDeleteTaxGroupsService } from './application/delete/business-partner-portal-delete-tax-groups.service.js';
import { BusinessPartnerPortalFindTaxGroupByIdService } from './application/find/business-partner-portal-find-tax-group-by-id.service.js';
import { BusinessPartnerPortalFindTaxGroupService } from './application/find/business-partner-portal-find-tax-group.service.js';
import { BusinessPartnerPortalGetTaxGroupsService } from './application/get/business-partner-portal-get-tax-groups.service.js';
import { BusinessPartnerPortalPaginateTaxGroupsService } from './application/paginate/business-partner-portal-paginate-tax-groups.service.js';
import { BusinessPartnerPortalUpdateTaxGroupByIdService } from './application/update/business-partner-portal-update-tax-group-by-id.service.js';
import { BusinessPartnerPortalUpdateTaxGroupsService } from './application/update/business-partner-portal-update-tax-groups.service.js';

// 4 - import handlers
import { BusinessPartnerPortalCreateTaxGroupHandler } from './application/create/business-partner-portal-create-tax-group.handler.js';
import { BusinessPartnerPortalDeleteTaxGroupByIdHandler } from './application/delete/business-partner-portal-delete-tax-group-by-id.handler.js';
import { BusinessPartnerPortalDeleteTaxGroupsHandler } from './application/delete/business-partner-portal-delete-tax-groups.handler.js';
import { BusinessPartnerPortalFindTaxGroupByIdHandler } from './application/find/business-partner-portal-find-tax-group-by-id.handler.js';
import { BusinessPartnerPortalFindTaxGroupHandler } from './application/find/business-partner-portal-find-tax-group.handler.js';
import { BusinessPartnerPortalGetTaxGroupsHandler } from './application/get/business-partner-portal-get-tax-groups.handler.js';
import { BusinessPartnerPortalPaginateTaxGroupsHandler } from './application/paginate/business-partner-portal-paginate-tax-groups.handler.js';
import { BusinessPartnerPortalUpdateTaxGroupByIdHandler } from './application/update/business-partner-portal-update-tax-group-by-id.handler.js';
import { BusinessPartnerPortalUpdateTaxGroupsHandler } from './application/update/business-partner-portal-update-tax-groups.handler.js';

// 5 - export services
export {
  BusinessPartnerPortalCreateTaxGroupService,
  BusinessPartnerPortalDeleteTaxGroupByIdService,
  BusinessPartnerPortalDeleteTaxGroupsService,
  BusinessPartnerPortalFindTaxGroupByIdService,
  BusinessPartnerPortalFindTaxGroupService,
  BusinessPartnerPortalGetTaxGroupsService,
  BusinessPartnerPortalPaginateTaxGroupsService,
  BusinessPartnerPortalUpdateTaxGroupByIdService,
  BusinessPartnerPortalUpdateTaxGroupsService,
};

// 6 - export handlers
export {
  BusinessPartnerPortalCreateTaxGroupHandler,
  BusinessPartnerPortalDeleteTaxGroupByIdHandler,
  BusinessPartnerPortalDeleteTaxGroupsHandler,
  BusinessPartnerPortalFindTaxGroupByIdHandler,
  BusinessPartnerPortalFindTaxGroupHandler,
  BusinessPartnerPortalGetTaxGroupsHandler,
  BusinessPartnerPortalPaginateTaxGroupsHandler,
  BusinessPartnerPortalUpdateTaxGroupByIdHandler,
  BusinessPartnerPortalUpdateTaxGroupsHandler,
};

export const BusinessPartnerPortalTaxGroupHandlers = [
  BusinessPartnerPortalCreateTaxGroupHandler,
  BusinessPartnerPortalPaginateTaxGroupsHandler,
  BusinessPartnerPortalGetTaxGroupsHandler,
  BusinessPartnerPortalFindTaxGroupByIdHandler,
  BusinessPartnerPortalFindTaxGroupHandler,
  BusinessPartnerPortalUpdateTaxGroupByIdHandler,
  BusinessPartnerPortalUpdateTaxGroupsHandler,
  BusinessPartnerPortalDeleteTaxGroupByIdHandler,
  BusinessPartnerPortalDeleteTaxGroupsHandler,
];

export const BusinessPartnerPortalTaxGroupServices = [
  BusinessPartnerPortalCreateTaxGroupService,
  BusinessPartnerPortalPaginateTaxGroupsService,
  BusinessPartnerPortalGetTaxGroupsService,
  BusinessPartnerPortalFindTaxGroupService,
  BusinessPartnerPortalFindTaxGroupByIdService,
  BusinessPartnerPortalUpdateTaxGroupByIdService,
  BusinessPartnerPortalUpdateTaxGroupsService,
  BusinessPartnerPortalDeleteTaxGroupByIdService,
  BusinessPartnerPortalDeleteTaxGroupsService,
];
