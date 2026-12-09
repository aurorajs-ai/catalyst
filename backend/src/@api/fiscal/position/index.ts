/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
// 1 - export DTOs
export { FiscalCreatePositionDto } from './dto/fiscal-create-position.dto.js';
export { FiscalPositionDto } from './dto/fiscal-position.dto.js';
export { FiscalUpdatePositionByIdDto } from './dto/fiscal-update-position-by-id.dto.js';
export { FiscalUpdatePositionsDto } from './dto/fiscal-update-positions.dto.js';

// 2 - export controllers
export {
  FiscalCreatePositionController,
  FiscalDeletePositionByIdController,
  FiscalDeletePositionsController,
  FiscalFindPositionByIdController,
  FiscalFindPositionController,
  FiscalGetPositionsController,
  FiscalPaginatePositionsController,
  FiscalUpdatePositionByIdController,
  FiscalUpdatePositionsController,
};

// 3 - export resolvers
export {
  FiscalCreatePositionResolver,
  FiscalDeletePositionByIdResolver,
  FiscalDeletePositionsResolver,
  FiscalFindPositionByIdResolver,
  FiscalFindPositionResolver,
  FiscalGetPositionsResolver,
  FiscalPaginatePositionsResolver,
  FiscalUpdatePositionByIdResolver,
  FiscalUpdatePositionsResolver,
};

// 4 - import controllers
import { FiscalCreatePositionController } from './controllers/fiscal-create-position.controller.js';
import { FiscalDeletePositionByIdController } from './controllers/fiscal-delete-position-by-id.controller.js';
import { FiscalDeletePositionsController } from './controllers/fiscal-delete-positions.controller.js';
import { FiscalFindPositionByIdController } from './controllers/fiscal-find-position-by-id.controller.js';
import { FiscalFindPositionController } from './controllers/fiscal-find-position.controller.js';
import { FiscalGetPositionsController } from './controllers/fiscal-get-positions.controller.js';
import { FiscalPaginatePositionsController } from './controllers/fiscal-paginate-positions.controller.js';
import { FiscalUpdatePositionByIdController } from './controllers/fiscal-update-position-by-id.controller.js';
import { FiscalUpdatePositionsController } from './controllers/fiscal-update-positions.controller.js';

// 5 - import resolvers
import { FiscalCreatePositionResolver } from './resolvers/fiscal-create-position.resolver.js';
import { FiscalDeletePositionByIdResolver } from './resolvers/fiscal-delete-position-by-id.resolver.js';
import { FiscalDeletePositionsResolver } from './resolvers/fiscal-delete-positions.resolver.js';
import { FiscalFindPositionByIdResolver } from './resolvers/fiscal-find-position-by-id.resolver.js';
import { FiscalFindPositionResolver } from './resolvers/fiscal-find-position.resolver.js';
import { FiscalGetPositionsResolver } from './resolvers/fiscal-get-positions.resolver.js';
import { FiscalPaginatePositionsResolver } from './resolvers/fiscal-paginate-positions.resolver.js';
import { FiscalUpdatePositionByIdResolver } from './resolvers/fiscal-update-position-by-id.resolver.js';
import { FiscalUpdatePositionsResolver } from './resolvers/fiscal-update-positions.resolver.js';

export const FiscalPositionApiControllers = [
  FiscalCreatePositionController,
  FiscalPaginatePositionsController,
  FiscalGetPositionsController,
  FiscalFindPositionByIdController,
  FiscalFindPositionController,
  FiscalUpdatePositionByIdController,
  FiscalUpdatePositionsController,
  FiscalDeletePositionByIdController,
  FiscalDeletePositionsController,
];

export const FiscalPositionApiResolvers = [
  FiscalCreatePositionResolver,
  FiscalPaginatePositionsResolver,
  FiscalGetPositionsResolver,
  FiscalFindPositionByIdResolver,
  FiscalFindPositionResolver,
  FiscalUpdatePositionByIdResolver,
  FiscalUpdatePositionsResolver,
  FiscalDeletePositionByIdResolver,
  FiscalDeletePositionsResolver,
];
