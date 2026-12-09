/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
// 1 - export DTOs
export { FiscalCreateTaxDto } from './dto/fiscal-create-tax.dto.js';
export { FiscalTaxDto } from './dto/fiscal-tax.dto.js';
export { FiscalUpdateTaxByIdDto } from './dto/fiscal-update-tax-by-id.dto.js';
export { FiscalUpdateTaxesDto } from './dto/fiscal-update-taxes.dto.js';

// 2 - export controllers
export {
  FiscalCreateTaxController,
  FiscalDeleteTaxByIdController,
  FiscalDeleteTaxesController,
  FiscalFindTaxByIdController,
  FiscalFindTaxController,
  FiscalGetTaxesController,
  FiscalPaginateTaxesController,
  FiscalUpdateTaxByIdController,
  FiscalUpdateTaxesController,
};

// 3 - export resolvers
export {
  FiscalCreateTaxResolver,
  FiscalDeleteTaxByIdResolver,
  FiscalDeleteTaxesResolver,
  FiscalFindTaxByIdResolver,
  FiscalFindTaxResolver,
  FiscalGetTaxesResolver,
  FiscalPaginateTaxesResolver,
  FiscalUpdateTaxByIdResolver,
  FiscalUpdateTaxesResolver,
};

// 4 - import controllers
import { FiscalCreateTaxController } from './controllers/fiscal-create-tax.controller.js';
import { FiscalDeleteTaxByIdController } from './controllers/fiscal-delete-tax-by-id.controller.js';
import { FiscalDeleteTaxesController } from './controllers/fiscal-delete-taxes.controller.js';
import { FiscalFindTaxByIdController } from './controllers/fiscal-find-tax-by-id.controller.js';
import { FiscalFindTaxController } from './controllers/fiscal-find-tax.controller.js';
import { FiscalGetTaxesController } from './controllers/fiscal-get-taxes.controller.js';
import { FiscalPaginateTaxesController } from './controllers/fiscal-paginate-taxes.controller.js';
import { FiscalUpdateTaxByIdController } from './controllers/fiscal-update-tax-by-id.controller.js';
import { FiscalUpdateTaxesController } from './controllers/fiscal-update-taxes.controller.js';

// 5 - import resolvers
import { FiscalCreateTaxResolver } from './resolvers/fiscal-create-tax.resolver.js';
import { FiscalDeleteTaxByIdResolver } from './resolvers/fiscal-delete-tax-by-id.resolver.js';
import { FiscalDeleteTaxesResolver } from './resolvers/fiscal-delete-taxes.resolver.js';
import { FiscalFindTaxByIdResolver } from './resolvers/fiscal-find-tax-by-id.resolver.js';
import { FiscalFindTaxResolver } from './resolvers/fiscal-find-tax.resolver.js';
import { FiscalGetTaxesResolver } from './resolvers/fiscal-get-taxes.resolver.js';
import { FiscalPaginateTaxesResolver } from './resolvers/fiscal-paginate-taxes.resolver.js';
import { FiscalUpdateTaxByIdResolver } from './resolvers/fiscal-update-tax-by-id.resolver.js';
import { FiscalUpdateTaxesResolver } from './resolvers/fiscal-update-taxes.resolver.js';

export const FiscalTaxApiControllers = [
  FiscalCreateTaxController,
  FiscalPaginateTaxesController,
  FiscalGetTaxesController,
  FiscalFindTaxByIdController,
  FiscalFindTaxController,
  FiscalUpdateTaxByIdController,
  FiscalUpdateTaxesController,
  FiscalDeleteTaxByIdController,
  FiscalDeleteTaxesController,
];

export const FiscalTaxApiResolvers = [
  FiscalCreateTaxResolver,
  FiscalPaginateTaxesResolver,
  FiscalGetTaxesResolver,
  FiscalFindTaxByIdResolver,
  FiscalFindTaxResolver,
  FiscalUpdateTaxByIdResolver,
  FiscalUpdateTaxesResolver,
  FiscalDeleteTaxByIdResolver,
  FiscalDeleteTaxesResolver,
];
