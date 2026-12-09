/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FiscalDrizzleTaxPositionRepository } from './infrastructure/drizzle/fiscal-drizzle-tax-position.repository.js';
export { fiscalTaxPositionTable } from './infrastructure/drizzle/fiscal-drizzle-tax-position.schema.js';

// 3 - import services
import { FiscalCreateTaxPositionService } from './application/create/fiscal-create-tax-position.service.js';
import { FiscalCreateTaxesPositionsService } from './application/create/fiscal-create-taxes-positions.service.js';
import { FiscalDeleteTaxPositionByIdService } from './application/delete/fiscal-delete-tax-position-by-id.service.js';
import { FiscalDeleteTaxesPositionsService } from './application/delete/fiscal-delete-taxes-positions.service.js';
import { FiscalFindTaxPositionByIdService } from './application/find/fiscal-find-tax-position-by-id.service.js';
import { FiscalFindTaxPositionService } from './application/find/fiscal-find-tax-position.service.js';
import { FiscalGetTaxesPositionsService } from './application/get/fiscal-get-taxes-positions.service.js';
import { FiscalPaginateTaxesPositionsService } from './application/paginate/fiscal-paginate-taxes-positions.service.js';
import { FiscalUpdateTaxPositionByIdService } from './application/update/fiscal-update-tax-position-by-id.service.js';
import { FiscalUpdateTaxesPositionsService } from './application/update/fiscal-update-taxes-positions.service.js';

// 4 - import handlers
import { FiscalCreateTaxPositionHandler } from './application/create/fiscal-create-tax-position.handler.js';
import { FiscalCreateTaxesPositionsHandler } from './application/create/fiscal-create-taxes-positions.handler.js';
import { FiscalDeleteTaxPositionByIdHandler } from './application/delete/fiscal-delete-tax-position-by-id.handler.js';
import { FiscalDeleteTaxesPositionsHandler } from './application/delete/fiscal-delete-taxes-positions.handler.js';
import { FiscalFindTaxPositionByIdHandler } from './application/find/fiscal-find-tax-position-by-id.handler.js';
import { FiscalFindTaxPositionHandler } from './application/find/fiscal-find-tax-position.handler.js';
import { FiscalGetTaxesPositionsHandler } from './application/get/fiscal-get-taxes-positions.handler.js';
import { FiscalPaginateTaxesPositionsHandler } from './application/paginate/fiscal-paginate-taxes-positions.handler.js';
import { FiscalUpdateTaxPositionByIdHandler } from './application/update/fiscal-update-tax-position-by-id.handler.js';
import { FiscalUpdateTaxesPositionsHandler } from './application/update/fiscal-update-taxes-positions.handler.js';

// 5 - export services
export {
  FiscalCreateTaxesPositionsService,
  FiscalCreateTaxPositionService,
  FiscalDeleteTaxesPositionsService,
  FiscalDeleteTaxPositionByIdService,
  FiscalFindTaxPositionByIdService,
  FiscalFindTaxPositionService,
  FiscalGetTaxesPositionsService,
  FiscalPaginateTaxesPositionsService,
  FiscalUpdateTaxesPositionsService,
  FiscalUpdateTaxPositionByIdService,
};

// 6 - export handlers
export {
  FiscalCreateTaxesPositionsHandler,
  FiscalCreateTaxPositionHandler,
  FiscalDeleteTaxesPositionsHandler,
  FiscalDeleteTaxPositionByIdHandler,
  FiscalFindTaxPositionByIdHandler,
  FiscalFindTaxPositionHandler,
  FiscalGetTaxesPositionsHandler,
  FiscalPaginateTaxesPositionsHandler,
  FiscalUpdateTaxesPositionsHandler,
  FiscalUpdateTaxPositionByIdHandler,
};

export const FiscalTaxPositionHandlers = [
  FiscalCreateTaxPositionHandler,
  FiscalCreateTaxesPositionsHandler,
  FiscalPaginateTaxesPositionsHandler,
  FiscalGetTaxesPositionsHandler,
  FiscalFindTaxPositionByIdHandler,
  FiscalFindTaxPositionHandler,
  FiscalUpdateTaxPositionByIdHandler,
  FiscalUpdateTaxesPositionsHandler,
  FiscalDeleteTaxPositionByIdHandler,
  FiscalDeleteTaxesPositionsHandler,
];

export const FiscalTaxPositionServices = [
  FiscalCreateTaxPositionService,
  FiscalCreateTaxesPositionsService,
  FiscalPaginateTaxesPositionsService,
  FiscalGetTaxesPositionsService,
  FiscalFindTaxPositionService,
  FiscalFindTaxPositionByIdService,
  FiscalUpdateTaxPositionByIdService,
  FiscalUpdateTaxesPositionsService,
  FiscalDeleteTaxPositionByIdService,
  FiscalDeleteTaxesPositionsService,
];
