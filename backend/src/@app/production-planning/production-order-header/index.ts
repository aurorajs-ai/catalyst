/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export type {
  ProductionPlanningCreateProductionOrderHeaderPayload,
  ProductionPlanningUpdateProductionOrderHeaderByIdPayload,
  ProductionPlanningUpdateProductionOrderHeadersPayload,
} from './application/production-planning-production-order-header.payload-types';
export { ProductionPlanningDrizzleProductionOrderHeaderRepository } from './infrastructure/drizzle/production-planning-drizzle-production-order-header.repository';
export { productionPlanningProductionOrderHeaderTable } from './infrastructure/drizzle/production-planning-drizzle-production-order-header.schema';

// 3 - import services
import { ProductionPlanningCreateProductionOrderHeaderService } from './application/create/production-planning-create-production-order-header.service';
import { ProductionPlanningDeleteProductionOrderHeaderByIdService } from './application/delete/production-planning-delete-production-order-header-by-id.service';
import { ProductionPlanningFindProductionOrderHeaderByIdService } from './application/find/production-planning-find-production-order-header-by-id.service';
import { ProductionPlanningFindProductionOrderHeaderService } from './application/find/production-planning-find-production-order-header.service';
import { ProductionPlanningGetProductionOrderHeadersService } from './application/get/production-planning-get-production-order-headers.service';
import { ProductionPlanningPaginateProductionOrderHeadersService } from './application/paginate/production-planning-paginate-production-order-headers.service';
import { ProductionPlanningUpdateProductionOrderHeaderByIdService } from './application/update/production-planning-update-production-order-header-by-id.service';

// 4 - import handlers
import { ProductionPlanningCreateProductionOrderHeaderHandler } from './application/create/production-planning-create-production-order-header.handler';
import { ProductionPlanningDeleteProductionOrderHeaderByIdHandler } from './application/delete/production-planning-delete-production-order-header-by-id.handler';
import { ProductionPlanningFindProductionOrderHeaderByIdHandler } from './application/find/production-planning-find-production-order-header-by-id.handler';
import { ProductionPlanningFindProductionOrderHeaderHandler } from './application/find/production-planning-find-production-order-header.handler';
import { ProductionPlanningGetProductionOrderHeadersHandler } from './application/get/production-planning-get-production-order-headers.handler';
import { ProductionPlanningPaginateProductionOrderHeadersHandler } from './application/paginate/production-planning-paginate-production-order-headers.handler';
import { ProductionPlanningProvisionProductionOrderHeaderHandler } from './application/provision/production-planning-provision-production-order-header.handler';
import { ProductionPlanningUpdateProductionOrderHeaderByIdHandler } from './application/update/production-planning-update-production-order-header-by-id.handler';

// 5 - export services
export {
  ProductionPlanningCreateProductionOrderHeaderService,
  ProductionPlanningDeleteProductionOrderHeaderByIdService,
  ProductionPlanningFindProductionOrderHeaderByIdService,
  ProductionPlanningFindProductionOrderHeaderService,
  ProductionPlanningGetProductionOrderHeadersService,
  ProductionPlanningPaginateProductionOrderHeadersService,
  ProductionPlanningUpdateProductionOrderHeaderByIdService,
};

// 6 - export handlers
export {
  ProductionPlanningCreateProductionOrderHeaderHandler,
  ProductionPlanningDeleteProductionOrderHeaderByIdHandler,
  ProductionPlanningFindProductionOrderHeaderByIdHandler,
  ProductionPlanningFindProductionOrderHeaderHandler,
  ProductionPlanningGetProductionOrderHeadersHandler,
  ProductionPlanningPaginateProductionOrderHeadersHandler,
  ProductionPlanningProvisionProductionOrderHeaderHandler,
  ProductionPlanningUpdateProductionOrderHeaderByIdHandler,
};

export const ProductionPlanningProductionOrderHeaderHandlers = [
  ProductionPlanningCreateProductionOrderHeaderHandler,
  ProductionPlanningPaginateProductionOrderHeadersHandler,
  ProductionPlanningGetProductionOrderHeadersHandler,
  ProductionPlanningFindProductionOrderHeaderByIdHandler,
  ProductionPlanningFindProductionOrderHeaderHandler,
  ProductionPlanningUpdateProductionOrderHeaderByIdHandler,
  ProductionPlanningDeleteProductionOrderHeaderByIdHandler,
  ProductionPlanningProvisionProductionOrderHeaderHandler,
];

export const ProductionPlanningProductionOrderHeaderServices = [
  ProductionPlanningCreateProductionOrderHeaderService,
  ProductionPlanningPaginateProductionOrderHeadersService,
  ProductionPlanningGetProductionOrderHeadersService,
  ProductionPlanningFindProductionOrderHeaderService,
  ProductionPlanningFindProductionOrderHeaderByIdService,
  ProductionPlanningUpdateProductionOrderHeaderByIdService,
  ProductionPlanningDeleteProductionOrderHeaderByIdService,
];
