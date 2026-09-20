/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ProductionPlanningDrizzleProductionCenterRepository } from './infrastructure/drizzle/production-planning-drizzle-production-center.repository.js';
export { productionPlanningProductionCenterTable } from './infrastructure/drizzle/production-planning-drizzle-production-center.schema.js';

// 3 - import services
import { ProductionPlanningCreateProductionCenterService } from './application/create/production-planning-create-production-center.service.js';
import { ProductionPlanningDeleteProductionCenterByIdService } from './application/delete/production-planning-delete-production-center-by-id.service.js';
import { ProductionPlanningFindProductionCenterByIdService } from './application/find/production-planning-find-production-center-by-id.service.js';
import { ProductionPlanningFindProductionCenterService } from './application/find/production-planning-find-production-center.service.js';
import { ProductionPlanningGetProductionCentersService } from './application/get/production-planning-get-production-centers.service.js';
import { ProductionPlanningPaginateProductionCentersService } from './application/paginate/production-planning-paginate-production-centers.service.js';
import { ProductionPlanningUpdateProductionCenterByIdService } from './application/update/production-planning-update-production-center-by-id.service.js';

// 4 - import handlers
import { ProductionPlanningCreateProductionCenterHandler } from './application/create/production-planning-create-production-center.handler.js';
import { ProductionPlanningDeleteProductionCenterByIdHandler } from './application/delete/production-planning-delete-production-center-by-id.handler.js';
import { ProductionPlanningFindProductionCenterByIdHandler } from './application/find/production-planning-find-production-center-by-id.handler.js';
import { ProductionPlanningFindProductionCenterHandler } from './application/find/production-planning-find-production-center.handler.js';
import { ProductionPlanningGetProductionCentersHandler } from './application/get/production-planning-get-production-centers.handler.js';
import { ProductionPlanningPaginateProductionCentersHandler } from './application/paginate/production-planning-paginate-production-centers.handler.js';
import { ProductionPlanningUpdateProductionCenterByIdHandler } from './application/update/production-planning-update-production-center-by-id.handler.js';

// 5 - export services
export {
  ProductionPlanningCreateProductionCenterService,
  ProductionPlanningDeleteProductionCenterByIdService,
  ProductionPlanningFindProductionCenterByIdService,
  ProductionPlanningFindProductionCenterService,
  ProductionPlanningGetProductionCentersService,
  ProductionPlanningPaginateProductionCentersService,
  ProductionPlanningUpdateProductionCenterByIdService,
};

// 6 - export handlers
export {
  ProductionPlanningCreateProductionCenterHandler,
  ProductionPlanningDeleteProductionCenterByIdHandler,
  ProductionPlanningFindProductionCenterByIdHandler,
  ProductionPlanningFindProductionCenterHandler,
  ProductionPlanningGetProductionCentersHandler,
  ProductionPlanningPaginateProductionCentersHandler,
  ProductionPlanningUpdateProductionCenterByIdHandler,
};

export const ProductionPlanningProductionCenterHandlers = [
  ProductionPlanningCreateProductionCenterHandler,
  ProductionPlanningPaginateProductionCentersHandler,
  ProductionPlanningGetProductionCentersHandler,
  ProductionPlanningFindProductionCenterByIdHandler,
  ProductionPlanningFindProductionCenterHandler,
  ProductionPlanningUpdateProductionCenterByIdHandler,
  ProductionPlanningDeleteProductionCenterByIdHandler,
];

export const ProductionPlanningProductionCenterServices = [
  ProductionPlanningCreateProductionCenterService,
  ProductionPlanningPaginateProductionCentersService,
  ProductionPlanningGetProductionCentersService,
  ProductionPlanningFindProductionCenterService,
  ProductionPlanningFindProductionCenterByIdService,
  ProductionPlanningUpdateProductionCenterByIdService,
  ProductionPlanningDeleteProductionCenterByIdService,
];
