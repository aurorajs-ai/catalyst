/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FiscalDrizzleTaxGroupRepository } from './infrastructure/drizzle/fiscal-drizzle-tax-group.repository.js';
export { fiscalTaxGroupTable } from './infrastructure/drizzle/fiscal-drizzle-tax-group.schema.js';

// 3 - import services
import { FiscalCreateTaxGroupService } from './application/create/fiscal-create-tax-group.service.js';
import { FiscalDeleteTaxGroupByIdService } from './application/delete/fiscal-delete-tax-group-by-id.service.js';
import { FiscalDeleteTaxGroupsService } from './application/delete/fiscal-delete-tax-groups.service.js';
import { FiscalFindTaxGroupByIdService } from './application/find/fiscal-find-tax-group-by-id.service.js';
import { FiscalFindTaxGroupService } from './application/find/fiscal-find-tax-group.service.js';
import { FiscalGetTaxGroupsService } from './application/get/fiscal-get-tax-groups.service.js';
import { FiscalPaginateTaxGroupsService } from './application/paginate/fiscal-paginate-tax-groups.service.js';
import { FiscalUpdateTaxGroupByIdService } from './application/update/fiscal-update-tax-group-by-id.service.js';
import { FiscalUpdateTaxGroupsService } from './application/update/fiscal-update-tax-groups.service.js';

// 4 - import handlers
import { FiscalCreateTaxGroupHandler } from './application/create/fiscal-create-tax-group.handler.js';
import { FiscalDeleteTaxGroupByIdHandler } from './application/delete/fiscal-delete-tax-group-by-id.handler.js';
import { FiscalDeleteTaxGroupsHandler } from './application/delete/fiscal-delete-tax-groups.handler.js';
import { FiscalFindTaxGroupByIdHandler } from './application/find/fiscal-find-tax-group-by-id.handler.js';
import { FiscalFindTaxGroupHandler } from './application/find/fiscal-find-tax-group.handler.js';
import { FiscalGetTaxGroupsHandler } from './application/get/fiscal-get-tax-groups.handler.js';
import { FiscalPaginateTaxGroupsHandler } from './application/paginate/fiscal-paginate-tax-groups.handler.js';
import { FiscalUpdateTaxGroupByIdHandler } from './application/update/fiscal-update-tax-group-by-id.handler.js';
import { FiscalUpdateTaxGroupsHandler } from './application/update/fiscal-update-tax-groups.handler.js';

// 5 - export services
export {
  FiscalCreateTaxGroupService,
  FiscalDeleteTaxGroupByIdService,
  FiscalDeleteTaxGroupsService,
  FiscalFindTaxGroupByIdService,
  FiscalFindTaxGroupService,
  FiscalGetTaxGroupsService,
  FiscalPaginateTaxGroupsService,
  FiscalUpdateTaxGroupByIdService,
  FiscalUpdateTaxGroupsService,
};

// 6 - export handlers
export {
  FiscalCreateTaxGroupHandler,
  FiscalDeleteTaxGroupByIdHandler,
  FiscalDeleteTaxGroupsHandler,
  FiscalFindTaxGroupByIdHandler,
  FiscalFindTaxGroupHandler,
  FiscalGetTaxGroupsHandler,
  FiscalPaginateTaxGroupsHandler,
  FiscalUpdateTaxGroupByIdHandler,
  FiscalUpdateTaxGroupsHandler,
};

export const FiscalTaxGroupHandlers = [
  FiscalCreateTaxGroupHandler,
  FiscalPaginateTaxGroupsHandler,
  FiscalGetTaxGroupsHandler,
  FiscalFindTaxGroupByIdHandler,
  FiscalFindTaxGroupHandler,
  FiscalUpdateTaxGroupByIdHandler,
  FiscalUpdateTaxGroupsHandler,
  FiscalDeleteTaxGroupByIdHandler,
  FiscalDeleteTaxGroupsHandler,
];

export const FiscalTaxGroupServices = [
  FiscalCreateTaxGroupService,
  FiscalPaginateTaxGroupsService,
  FiscalGetTaxGroupsService,
  FiscalFindTaxGroupService,
  FiscalFindTaxGroupByIdService,
  FiscalUpdateTaxGroupByIdService,
  FiscalUpdateTaxGroupsService,
  FiscalDeleteTaxGroupByIdService,
  FiscalDeleteTaxGroupsService,
];
