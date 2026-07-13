/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateProductionOrderHeaderDto } from './dto/production-planning-create-production-order-header.dto';
export { ProductionPlanningProductionOrderHeaderDto } from './dto/production-planning-production-order-header.dto';
export { ProductionPlanningUpdateProductionOrderHeaderByIdDto } from './dto/production-planning-update-production-order-header-by-id.dto';
export { ProductionPlanningUpdateProductionOrderHeadersDto } from './dto/production-planning-update-production-order-headers.dto';

// 2 - export controllers
export {
  ProductionPlanningCreateProductionOrderHeaderController,
  ProductionPlanningDeleteProductionOrderHeaderByIdController,
  ProductionPlanningFindProductionOrderHeaderByIdController,
  ProductionPlanningFindProductionOrderHeaderController,
  ProductionPlanningGetProductionOrderHeadersController,
  ProductionPlanningPaginateProductionOrderHeadersController,
  ProductionPlanningProvisionProductionOrderHeaderController,
  ProductionPlanningUpdateProductionOrderHeaderByIdController,
};

// 3 - export resolvers
export {
  ProductionPlanningCreateProductionOrderHeaderResolver,
  ProductionPlanningDeleteProductionOrderHeaderByIdResolver,
  ProductionPlanningFindProductionOrderHeaderByIdResolver,
  ProductionPlanningFindProductionOrderHeaderResolver,
  ProductionPlanningGetProductionOrderHeadersResolver,
  ProductionPlanningPaginateProductionOrderHeadersResolver,
  ProductionPlanningProvisionProductionOrderHeaderResolver,
  ProductionPlanningUpdateProductionOrderHeaderByIdResolver,
};

// 4 - import controllers
import { ProductionPlanningCreateProductionOrderHeaderController } from './controllers/production-planning-create-production-order-header.controller';
import { ProductionPlanningDeleteProductionOrderHeaderByIdController } from './controllers/production-planning-delete-production-order-header-by-id.controller';
import { ProductionPlanningFindProductionOrderHeaderByIdController } from './controllers/production-planning-find-production-order-header-by-id.controller';
import { ProductionPlanningFindProductionOrderHeaderController } from './controllers/production-planning-find-production-order-header.controller';
import { ProductionPlanningGetProductionOrderHeadersController } from './controllers/production-planning-get-production-order-headers.controller';
import { ProductionPlanningPaginateProductionOrderHeadersController } from './controllers/production-planning-paginate-production-order-headers.controller';
import { ProductionPlanningProvisionProductionOrderHeaderController } from './controllers/production-planning-provision-production-order-header.controller';
import { ProductionPlanningUpdateProductionOrderHeaderByIdController } from './controllers/production-planning-update-production-order-header-by-id.controller';

// 5 - import resolvers
import { ProductionPlanningCreateProductionOrderHeaderResolver } from './resolvers/production-planning-create-production-order-header.resolver';
import { ProductionPlanningDeleteProductionOrderHeaderByIdResolver } from './resolvers/production-planning-delete-production-order-header-by-id.resolver';
import { ProductionPlanningFindProductionOrderHeaderByIdResolver } from './resolvers/production-planning-find-production-order-header-by-id.resolver';
import { ProductionPlanningFindProductionOrderHeaderResolver } from './resolvers/production-planning-find-production-order-header.resolver';
import { ProductionPlanningGetProductionOrderHeadersResolver } from './resolvers/production-planning-get-production-order-headers.resolver';
import { ProductionPlanningPaginateProductionOrderHeadersResolver } from './resolvers/production-planning-paginate-production-order-headers.resolver';
import { ProductionPlanningProvisionProductionOrderHeaderResolver } from './resolvers/production-planning-provision-production-order-header.resolver';
import { ProductionPlanningUpdateProductionOrderHeaderByIdResolver } from './resolvers/production-planning-update-production-order-header-by-id.resolver';

export const ProductionPlanningProductionOrderHeaderApiControllers = [
  ProductionPlanningCreateProductionOrderHeaderController,
  ProductionPlanningPaginateProductionOrderHeadersController,
  ProductionPlanningGetProductionOrderHeadersController,
  ProductionPlanningFindProductionOrderHeaderByIdController,
  ProductionPlanningFindProductionOrderHeaderController,
  ProductionPlanningUpdateProductionOrderHeaderByIdController,
  ProductionPlanningDeleteProductionOrderHeaderByIdController,
  ProductionPlanningProvisionProductionOrderHeaderController,
];

export const ProductionPlanningProductionOrderHeaderApiResolvers = [
  ProductionPlanningCreateProductionOrderHeaderResolver,
  ProductionPlanningPaginateProductionOrderHeadersResolver,
  ProductionPlanningGetProductionOrderHeadersResolver,
  ProductionPlanningFindProductionOrderHeaderByIdResolver,
  ProductionPlanningFindProductionOrderHeaderResolver,
  ProductionPlanningUpdateProductionOrderHeaderByIdResolver,
  ProductionPlanningDeleteProductionOrderHeaderByIdResolver,
  ProductionPlanningProvisionProductionOrderHeaderResolver,
];
