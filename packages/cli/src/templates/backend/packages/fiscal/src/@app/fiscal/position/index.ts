/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FiscalDrizzlePositionRepository } from './infrastructure/drizzle/fiscal-drizzle-position.repository.js';
export { fiscalPositionTable } from './infrastructure/drizzle/fiscal-drizzle-position.schema.js';

// 3 - import services
import { FiscalCreatePositionService } from './application/create/fiscal-create-position.service.js';
import { FiscalDeletePositionByIdService } from './application/delete/fiscal-delete-position-by-id.service.js';
import { FiscalDeletePositionsService } from './application/delete/fiscal-delete-positions.service.js';
import { FiscalFindPositionByIdService } from './application/find/fiscal-find-position-by-id.service.js';
import { FiscalFindPositionService } from './application/find/fiscal-find-position.service.js';
import { FiscalGetPositionsService } from './application/get/fiscal-get-positions.service.js';
import { FiscalPaginatePositionsService } from './application/paginate/fiscal-paginate-positions.service.js';
import { FiscalUpdatePositionByIdService } from './application/update/fiscal-update-position-by-id.service.js';
import { FiscalUpdatePositionsService } from './application/update/fiscal-update-positions.service.js';

// 4 - import handlers
import { FiscalCreatePositionHandler } from './application/create/fiscal-create-position.handler.js';
import { FiscalDeletePositionByIdHandler } from './application/delete/fiscal-delete-position-by-id.handler.js';
import { FiscalDeletePositionsHandler } from './application/delete/fiscal-delete-positions.handler.js';
import { FiscalFindPositionByIdHandler } from './application/find/fiscal-find-position-by-id.handler.js';
import { FiscalFindPositionHandler } from './application/find/fiscal-find-position.handler.js';
import { FiscalGetPositionsHandler } from './application/get/fiscal-get-positions.handler.js';
import { FiscalPaginatePositionsHandler } from './application/paginate/fiscal-paginate-positions.handler.js';
import { FiscalUpdatePositionByIdHandler } from './application/update/fiscal-update-position-by-id.handler.js';
import { FiscalUpdatePositionsHandler } from './application/update/fiscal-update-positions.handler.js';

// 5 - export services
export {
  FiscalCreatePositionService,
  FiscalDeletePositionByIdService,
  FiscalDeletePositionsService,
  FiscalFindPositionByIdService,
  FiscalFindPositionService,
  FiscalGetPositionsService,
  FiscalPaginatePositionsService,
  FiscalUpdatePositionByIdService,
  FiscalUpdatePositionsService,
};

// 6 - export handlers
export {
  FiscalCreatePositionHandler,
  FiscalDeletePositionByIdHandler,
  FiscalDeletePositionsHandler,
  FiscalFindPositionByIdHandler,
  FiscalFindPositionHandler,
  FiscalGetPositionsHandler,
  FiscalPaginatePositionsHandler,
  FiscalUpdatePositionByIdHandler,
  FiscalUpdatePositionsHandler,
};

export const FiscalPositionHandlers = [
  FiscalCreatePositionHandler,
  FiscalPaginatePositionsHandler,
  FiscalGetPositionsHandler,
  FiscalFindPositionByIdHandler,
  FiscalFindPositionHandler,
  FiscalUpdatePositionByIdHandler,
  FiscalUpdatePositionsHandler,
  FiscalDeletePositionByIdHandler,
  FiscalDeletePositionsHandler,
];

export const FiscalPositionServices = [
  FiscalCreatePositionService,
  FiscalPaginatePositionsService,
  FiscalGetPositionsService,
  FiscalFindPositionService,
  FiscalFindPositionByIdService,
  FiscalUpdatePositionByIdService,
  FiscalUpdatePositionsService,
  FiscalDeletePositionByIdService,
  FiscalDeletePositionsService,
];
