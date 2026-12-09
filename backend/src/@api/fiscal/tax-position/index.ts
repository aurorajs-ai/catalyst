/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
// 1 - export DTOs
export { FiscalCreateTaxPositionDto } from './dto/fiscal-create-tax-position.dto.js';
export { FiscalTaxPositionDto } from './dto/fiscal-tax-position.dto.js';
export { FiscalUpdateTaxPositionByIdDto } from './dto/fiscal-update-tax-position-by-id.dto.js';
export { FiscalUpdateTaxesPositionsDto } from './dto/fiscal-update-taxes-positions.dto.js';

// 2 - export controllers
export {
  FiscalCreateTaxesPositionsController,
  FiscalCreateTaxPositionController,
  FiscalDeleteTaxesPositionsController,
  FiscalDeleteTaxPositionByIdController,
  FiscalFindTaxPositionByIdController,
  FiscalFindTaxPositionController,
  FiscalGetTaxesPositionsController,
  FiscalPaginateTaxesPositionsController,
  FiscalUpdateTaxesPositionsController,
  FiscalUpdateTaxPositionByIdController,
};

// 3 - export resolvers
export {
  FiscalCreateTaxesPositionsResolver,
  FiscalCreateTaxPositionResolver,
  FiscalDeleteTaxesPositionsResolver,
  FiscalDeleteTaxPositionByIdResolver,
  FiscalFindTaxPositionByIdResolver,
  FiscalFindTaxPositionResolver,
  FiscalGetTaxesPositionsResolver,
  FiscalPaginateTaxesPositionsResolver,
  FiscalUpdateTaxesPositionsResolver,
  FiscalUpdateTaxPositionByIdResolver,
};

// 4 - import controllers
import { FiscalCreateTaxPositionController } from './controllers/fiscal-create-tax-position.controller.js';
import { FiscalCreateTaxesPositionsController } from './controllers/fiscal-create-taxes-positions.controller.js';
import { FiscalDeleteTaxPositionByIdController } from './controllers/fiscal-delete-tax-position-by-id.controller.js';
import { FiscalDeleteTaxesPositionsController } from './controllers/fiscal-delete-taxes-positions.controller.js';
import { FiscalFindTaxPositionByIdController } from './controllers/fiscal-find-tax-position-by-id.controller.js';
import { FiscalFindTaxPositionController } from './controllers/fiscal-find-tax-position.controller.js';
import { FiscalGetTaxesPositionsController } from './controllers/fiscal-get-taxes-positions.controller.js';
import { FiscalPaginateTaxesPositionsController } from './controllers/fiscal-paginate-taxes-positions.controller.js';
import { FiscalUpdateTaxPositionByIdController } from './controllers/fiscal-update-tax-position-by-id.controller.js';
import { FiscalUpdateTaxesPositionsController } from './controllers/fiscal-update-taxes-positions.controller.js';

// 5 - import resolvers
import { FiscalCreateTaxPositionResolver } from './resolvers/fiscal-create-tax-position.resolver.js';
import { FiscalCreateTaxesPositionsResolver } from './resolvers/fiscal-create-taxes-positions.resolver.js';
import { FiscalDeleteTaxPositionByIdResolver } from './resolvers/fiscal-delete-tax-position-by-id.resolver.js';
import { FiscalDeleteTaxesPositionsResolver } from './resolvers/fiscal-delete-taxes-positions.resolver.js';
import { FiscalFindTaxPositionByIdResolver } from './resolvers/fiscal-find-tax-position-by-id.resolver.js';
import { FiscalFindTaxPositionResolver } from './resolvers/fiscal-find-tax-position.resolver.js';
import { FiscalGetTaxesPositionsResolver } from './resolvers/fiscal-get-taxes-positions.resolver.js';
import { FiscalPaginateTaxesPositionsResolver } from './resolvers/fiscal-paginate-taxes-positions.resolver.js';
import { FiscalUpdateTaxPositionByIdResolver } from './resolvers/fiscal-update-tax-position-by-id.resolver.js';
import { FiscalUpdateTaxesPositionsResolver } from './resolvers/fiscal-update-taxes-positions.resolver.js';

export const FiscalTaxPositionApiControllers = [
  FiscalCreateTaxPositionController,
  FiscalCreateTaxesPositionsController,
  FiscalPaginateTaxesPositionsController,
  FiscalGetTaxesPositionsController,
  FiscalFindTaxPositionByIdController,
  FiscalFindTaxPositionController,
  FiscalUpdateTaxPositionByIdController,
  FiscalUpdateTaxesPositionsController,
  FiscalDeleteTaxPositionByIdController,
  FiscalDeleteTaxesPositionsController,
];

export const FiscalTaxPositionApiResolvers = [
  FiscalCreateTaxPositionResolver,
  FiscalCreateTaxesPositionsResolver,
  FiscalPaginateTaxesPositionsResolver,
  FiscalGetTaxesPositionsResolver,
  FiscalFindTaxPositionByIdResolver,
  FiscalFindTaxPositionResolver,
  FiscalUpdateTaxPositionByIdResolver,
  FiscalUpdateTaxesPositionsResolver,
  FiscalDeleteTaxPositionByIdResolver,
  FiscalDeleteTaxesPositionsResolver,
];
