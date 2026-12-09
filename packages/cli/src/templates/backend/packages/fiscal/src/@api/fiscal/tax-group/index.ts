/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
// 1 - export DTOs
export { FiscalCreateTaxGroupDto } from './dto/fiscal-create-tax-group.dto.js';
export { FiscalTaxGroupDto } from './dto/fiscal-tax-group.dto.js';
export { FiscalUpdateTaxGroupByIdDto } from './dto/fiscal-update-tax-group-by-id.dto.js';
export { FiscalUpdateTaxGroupsDto } from './dto/fiscal-update-tax-groups.dto.js';

// 2 - export controllers
export {
  FiscalCreateTaxGroupController,
  FiscalDeleteTaxGroupByIdController,
  FiscalDeleteTaxGroupsController,
  FiscalFindTaxGroupByIdController,
  FiscalFindTaxGroupController,
  FiscalGetTaxGroupsController,
  FiscalPaginateTaxGroupsController,
  FiscalUpdateTaxGroupByIdController,
  FiscalUpdateTaxGroupsController,
};

// 3 - export resolvers
export {
  FiscalCreateTaxGroupResolver,
  FiscalDeleteTaxGroupByIdResolver,
  FiscalDeleteTaxGroupsResolver,
  FiscalFindTaxGroupByIdResolver,
  FiscalFindTaxGroupResolver,
  FiscalGetTaxGroupsResolver,
  FiscalPaginateTaxGroupsResolver,
  FiscalUpdateTaxGroupByIdResolver,
  FiscalUpdateTaxGroupsResolver,
};

// 4 - import controllers
import { FiscalCreateTaxGroupController } from './controllers/fiscal-create-tax-group.controller.js';
import { FiscalDeleteTaxGroupByIdController } from './controllers/fiscal-delete-tax-group-by-id.controller.js';
import { FiscalDeleteTaxGroupsController } from './controllers/fiscal-delete-tax-groups.controller.js';
import { FiscalFindTaxGroupByIdController } from './controllers/fiscal-find-tax-group-by-id.controller.js';
import { FiscalFindTaxGroupController } from './controllers/fiscal-find-tax-group.controller.js';
import { FiscalGetTaxGroupsController } from './controllers/fiscal-get-tax-groups.controller.js';
import { FiscalPaginateTaxGroupsController } from './controllers/fiscal-paginate-tax-groups.controller.js';
import { FiscalUpdateTaxGroupByIdController } from './controllers/fiscal-update-tax-group-by-id.controller.js';
import { FiscalUpdateTaxGroupsController } from './controllers/fiscal-update-tax-groups.controller.js';

// 5 - import resolvers
import { FiscalCreateTaxGroupResolver } from './resolvers/fiscal-create-tax-group.resolver.js';
import { FiscalDeleteTaxGroupByIdResolver } from './resolvers/fiscal-delete-tax-group-by-id.resolver.js';
import { FiscalDeleteTaxGroupsResolver } from './resolvers/fiscal-delete-tax-groups.resolver.js';
import { FiscalFindTaxGroupByIdResolver } from './resolvers/fiscal-find-tax-group-by-id.resolver.js';
import { FiscalFindTaxGroupResolver } from './resolvers/fiscal-find-tax-group.resolver.js';
import { FiscalGetTaxGroupsResolver } from './resolvers/fiscal-get-tax-groups.resolver.js';
import { FiscalPaginateTaxGroupsResolver } from './resolvers/fiscal-paginate-tax-groups.resolver.js';
import { FiscalUpdateTaxGroupByIdResolver } from './resolvers/fiscal-update-tax-group-by-id.resolver.js';
import { FiscalUpdateTaxGroupsResolver } from './resolvers/fiscal-update-tax-groups.resolver.js';

export const FiscalTaxGroupApiControllers = [
  FiscalCreateTaxGroupController,
  FiscalPaginateTaxGroupsController,
  FiscalGetTaxGroupsController,
  FiscalFindTaxGroupByIdController,
  FiscalFindTaxGroupController,
  FiscalUpdateTaxGroupByIdController,
  FiscalUpdateTaxGroupsController,
  FiscalDeleteTaxGroupByIdController,
  FiscalDeleteTaxGroupsController,
];

export const FiscalTaxGroupApiResolvers = [
  FiscalCreateTaxGroupResolver,
  FiscalPaginateTaxGroupsResolver,
  FiscalGetTaxGroupsResolver,
  FiscalFindTaxGroupByIdResolver,
  FiscalFindTaxGroupResolver,
  FiscalUpdateTaxGroupByIdResolver,
  FiscalUpdateTaxGroupsResolver,
  FiscalDeleteTaxGroupByIdResolver,
  FiscalDeleteTaxGroupsResolver,
];
