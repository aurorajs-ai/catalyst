/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ProductionPlanningDrizzleProductionCenterRepository } from './infrastructure/drizzle/production-planning-drizzle-production-center.repository';
export { productionPlanningProductionCenterTable } from './infrastructure/drizzle/production-planning-drizzle-production-center.schema';

// 3 - import services
import { ProductionPlanningCreateProductionCenterService } from './application/create/production-planning-create-production-center.service';
import { ProductionPlanningDeleteProductionCenterByIdService } from './application/delete/production-planning-delete-production-center-by-id.service';
import { ProductionPlanningFindProductionCenterByIdService } from './application/find/production-planning-find-production-center-by-id.service';
import { ProductionPlanningFindProductionCenterService } from './application/find/production-planning-find-production-center.service';
import { ProductionPlanningGetProductionCentersService } from './application/get/production-planning-get-production-centers.service';
import { ProductionPlanningPaginateProductionCentersService } from './application/paginate/production-planning-paginate-production-centers.service';
import { ProductionPlanningUpdateProductionCenterByIdService } from './application/update/production-planning-update-production-center-by-id.service';

// 4 - import handlers
import { ProductionPlanningCreateProductionCenterHandler } from './application/create/production-planning-create-production-center.handler';
import { ProductionPlanningDeleteProductionCenterByIdHandler } from './application/delete/production-planning-delete-production-center-by-id.handler';
import { ProductionPlanningFindProductionCenterByIdHandler } from './application/find/production-planning-find-production-center-by-id.handler';
import { ProductionPlanningFindProductionCenterHandler } from './application/find/production-planning-find-production-center.handler';
import { ProductionPlanningGetProductionCentersHandler } from './application/get/production-planning-get-production-centers.handler';
import { ProductionPlanningPaginateProductionCentersHandler } from './application/paginate/production-planning-paginate-production-centers.handler';
import { ProductionPlanningUpdateProductionCenterByIdHandler } from './application/update/production-planning-update-production-center-by-id.handler';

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
