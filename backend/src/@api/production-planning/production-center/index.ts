/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateProductionCenterDto } from './dto/production-planning-create-production-center.dto';
export { ProductionPlanningProductionCenterDto } from './dto/production-planning-production-center.dto';
export { ProductionPlanningUpdateProductionCenterByIdDto } from './dto/production-planning-update-production-center-by-id.dto';
export { ProductionPlanningUpdateProductionCentersDto } from './dto/production-planning-update-production-centers.dto';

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
import { ProductionPlanningCreateProductionCenterController } from './controllers/production-planning-create-production-center.controller';
import { ProductionPlanningDeleteProductionCenterByIdController } from './controllers/production-planning-delete-production-center-by-id.controller';
import { ProductionPlanningFindProductionCenterByIdController } from './controllers/production-planning-find-production-center-by-id.controller';
import { ProductionPlanningFindProductionCenterController } from './controllers/production-planning-find-production-center.controller';
import { ProductionPlanningGetProductionCentersController } from './controllers/production-planning-get-production-centers.controller';
import { ProductionPlanningPaginateProductionCentersController } from './controllers/production-planning-paginate-production-centers.controller';
import { ProductionPlanningUpdateProductionCenterByIdController } from './controllers/production-planning-update-production-center-by-id.controller';

// 5 - import resolvers
import { ProductionPlanningCreateProductionCenterResolver } from './resolvers/production-planning-create-production-center.resolver';
import { ProductionPlanningDeleteProductionCenterByIdResolver } from './resolvers/production-planning-delete-production-center-by-id.resolver';
import { ProductionPlanningFindProductionCenterByIdResolver } from './resolvers/production-planning-find-production-center-by-id.resolver';
import { ProductionPlanningFindProductionCenterResolver } from './resolvers/production-planning-find-production-center.resolver';
import { ProductionPlanningGetProductionCentersResolver } from './resolvers/production-planning-get-production-centers.resolver';
import { ProductionPlanningPaginateProductionCentersResolver } from './resolvers/production-planning-paginate-production-centers.resolver';
import { ProductionPlanningUpdateProductionCenterByIdResolver } from './resolvers/production-planning-update-production-center-by-id.resolver';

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
