/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FiscalDrizzleTaxRepository } from './infrastructure/drizzle/fiscal-drizzle-tax.repository.js';
export { fiscalTaxTable } from './infrastructure/drizzle/fiscal-drizzle-tax.schema.js';

// 3 - import services
import { FiscalCreateTaxService } from './application/create/fiscal-create-tax.service.js';
import { FiscalDeleteTaxByIdService } from './application/delete/fiscal-delete-tax-by-id.service.js';
import { FiscalDeleteTaxesService } from './application/delete/fiscal-delete-taxes.service.js';
import { FiscalFindTaxByIdService } from './application/find/fiscal-find-tax-by-id.service.js';
import { FiscalFindTaxService } from './application/find/fiscal-find-tax.service.js';
import { FiscalGetTaxesService } from './application/get/fiscal-get-taxes.service.js';
import { FiscalPaginateTaxesService } from './application/paginate/fiscal-paginate-taxes.service.js';
import { FiscalUpdateTaxByIdService } from './application/update/fiscal-update-tax-by-id.service.js';
import { FiscalUpdateTaxesService } from './application/update/fiscal-update-taxes.service.js';

// 4 - import handlers
import { FiscalCreateTaxHandler } from './application/create/fiscal-create-tax.handler.js';
import { FiscalDeleteTaxByIdHandler } from './application/delete/fiscal-delete-tax-by-id.handler.js';
import { FiscalDeleteTaxesHandler } from './application/delete/fiscal-delete-taxes.handler.js';
import { FiscalFindTaxByIdHandler } from './application/find/fiscal-find-tax-by-id.handler.js';
import { FiscalFindTaxHandler } from './application/find/fiscal-find-tax.handler.js';
import { FiscalGetTaxesHandler } from './application/get/fiscal-get-taxes.handler.js';
import { FiscalPaginateTaxesHandler } from './application/paginate/fiscal-paginate-taxes.handler.js';
import { FiscalUpdateTaxByIdHandler } from './application/update/fiscal-update-tax-by-id.handler.js';
import { FiscalUpdateTaxesHandler } from './application/update/fiscal-update-taxes.handler.js';

// 5 - export services
export {
  FiscalCreateTaxService,
  FiscalDeleteTaxByIdService,
  FiscalDeleteTaxesService,
  FiscalFindTaxByIdService,
  FiscalFindTaxService,
  FiscalGetTaxesService,
  FiscalPaginateTaxesService,
  FiscalUpdateTaxByIdService,
  FiscalUpdateTaxesService,
};

// 6 - export handlers
export {
  FiscalCreateTaxHandler,
  FiscalDeleteTaxByIdHandler,
  FiscalDeleteTaxesHandler,
  FiscalFindTaxByIdHandler,
  FiscalFindTaxHandler,
  FiscalGetTaxesHandler,
  FiscalPaginateTaxesHandler,
  FiscalUpdateTaxByIdHandler,
  FiscalUpdateTaxesHandler,
};

export const FiscalTaxHandlers = [
  FiscalCreateTaxHandler,
  FiscalPaginateTaxesHandler,
  FiscalGetTaxesHandler,
  FiscalFindTaxByIdHandler,
  FiscalFindTaxHandler,
  FiscalUpdateTaxByIdHandler,
  FiscalUpdateTaxesHandler,
  FiscalDeleteTaxByIdHandler,
  FiscalDeleteTaxesHandler,
];

export const FiscalTaxServices = [
  FiscalCreateTaxService,
  FiscalPaginateTaxesService,
  FiscalGetTaxesService,
  FiscalFindTaxService,
  FiscalFindTaxByIdService,
  FiscalUpdateTaxByIdService,
  FiscalUpdateTaxesService,
  FiscalDeleteTaxByIdService,
  FiscalDeleteTaxesService,
];
