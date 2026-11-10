/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateProductionCenterDto } from './dto/production-planning-create-production-center.dto.js';
export { ProductionPlanningProductionCenterDto } from './dto/production-planning-production-center.dto.js';
export { ProductionPlanningUpdateProductionCenterByIdDto } from './dto/production-planning-update-production-center-by-id.dto.js';
export { ProductionPlanningUpdateProductionCentersDto } from './dto/production-planning-update-production-centers.dto.js';

// 2 - export controllers
export {
  ProductionPlanningCreateProductionCenterController,
  ProductionPlanningDeleteProductionCenterByIdController,
  ProductionPlanningFindProductionCenterByIdController,
  ProductionPlanningFindProductionCenterController,
  ProductionPlanningGetProductionCentersController,
  ProductionPlanningPaginateProductionCentersController,
  ProductionPlanningUpdateProductionCenterByIdController,
};

// 3 - export resolvers
export {
  ProductionPlanningCreateProductionCenterResolver,
  ProductionPlanningDeleteProductionCenterByIdResolver,
  ProductionPlanningFindProductionCenterByIdResolver,
  ProductionPlanningFindProductionCenterResolver,
  ProductionPlanningGetProductionCentersResolver,
  ProductionPlanningPaginateProductionCentersResolver,
  ProductionPlanningUpdateProductionCenterByIdResolver,
};

// 4 - import controllers
import { ProductionPlanningCreateProductionCenterController } from './controllers/production-planning-create-production-center.controller.js';
import { ProductionPlanningDeleteProductionCenterByIdController } from './controllers/production-planning-delete-production-center-by-id.controller.js';
import { ProductionPlanningFindProductionCenterByIdController } from './controllers/production-planning-find-production-center-by-id.controller.js';
import { ProductionPlanningFindProductionCenterController } from './controllers/production-planning-find-production-center.controller.js';
import { ProductionPlanningGetProductionCentersController } from './controllers/production-planning-get-production-centers.controller.js';
import { ProductionPlanningPaginateProductionCentersController } from './controllers/production-planning-paginate-production-centers.controller.js';
import { ProductionPlanningUpdateProductionCenterByIdController } from './controllers/production-planning-update-production-center-by-id.controller.js';

// 5 - import resolvers
import { ProductionPlanningCreateProductionCenterResolver } from './resolvers/production-planning-create-production-center.resolver.js';
import { ProductionPlanningDeleteProductionCenterByIdResolver } from './resolvers/production-planning-delete-production-center-by-id.resolver.js';
import { ProductionPlanningFindProductionCenterByIdResolver } from './resolvers/production-planning-find-production-center-by-id.resolver.js';
import { ProductionPlanningFindProductionCenterResolver } from './resolvers/production-planning-find-production-center.resolver.js';
import { ProductionPlanningGetProductionCentersResolver } from './resolvers/production-planning-get-production-centers.resolver.js';
import { ProductionPlanningPaginateProductionCentersResolver } from './resolvers/production-planning-paginate-production-centers.resolver.js';
import { ProductionPlanningUpdateProductionCenterByIdResolver } from './resolvers/production-planning-update-production-center-by-id.resolver.js';

export const ProductionPlanningProductionCenterApiControllers = [
  ProductionPlanningCreateProductionCenterController,
  ProductionPlanningPaginateProductionCentersController,
  ProductionPlanningGetProductionCentersController,
  ProductionPlanningFindProductionCenterByIdController,
  ProductionPlanningFindProductionCenterController,
  ProductionPlanningUpdateProductionCenterByIdController,
  ProductionPlanningDeleteProductionCenterByIdController,
];

export const ProductionPlanningProductionCenterApiResolvers = [
  ProductionPlanningCreateProductionCenterResolver,
  ProductionPlanningPaginateProductionCentersResolver,
  ProductionPlanningGetProductionCentersResolver,
  ProductionPlanningFindProductionCenterByIdResolver,
  ProductionPlanningFindProductionCenterResolver,
  ProductionPlanningUpdateProductionCenterByIdResolver,
  ProductionPlanningDeleteProductionCenterByIdResolver,
];
