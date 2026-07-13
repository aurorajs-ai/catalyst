/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ProductionPlanningDrizzleProductRepository } from './infrastructure/drizzle/production-planning-drizzle-product.repository';
export { productionPlanningProductTable } from './infrastructure/drizzle/production-planning-drizzle-product.schema';

// 3 - import services
import { ProductionPlanningCreateProductService } from './application/create/production-planning-create-product.service';
import { ProductionPlanningDeleteProductByIdService } from './application/delete/production-planning-delete-product-by-id.service';
import { ProductionPlanningFindProductByIdService } from './application/find/production-planning-find-product-by-id.service';
import { ProductionPlanningFindProductService } from './application/find/production-planning-find-product.service';
import { ProductionPlanningGetProductsService } from './application/get/production-planning-get-products.service';
import { ProductionPlanningPaginateProductsService } from './application/paginate/production-planning-paginate-products.service';
import { ProductionPlanningUpdateProductByIdService } from './application/update/production-planning-update-product-by-id.service';

// 4 - import handlers
import { ProductionPlanningCreateProductHandler } from './application/create/production-planning-create-product.handler';
import { ProductionPlanningDeleteProductByIdHandler } from './application/delete/production-planning-delete-product-by-id.handler';
import { ProductionPlanningFindProductByIdHandler } from './application/find/production-planning-find-product-by-id.handler';
import { ProductionPlanningFindProductHandler } from './application/find/production-planning-find-product.handler';
import { ProductionPlanningGetProductsHandler } from './application/get/production-planning-get-products.handler';
import { ProductionPlanningPaginateProductsHandler } from './application/paginate/production-planning-paginate-products.handler';
import { ProductionPlanningUpdateProductByIdHandler } from './application/update/production-planning-update-product-by-id.handler';

// 5 - export services
export {
  ProductionPlanningCreateProductService,
  ProductionPlanningDeleteProductByIdService,
  ProductionPlanningFindProductByIdService,
  ProductionPlanningFindProductService,
  ProductionPlanningGetProductsService,
  ProductionPlanningPaginateProductsService,
  ProductionPlanningUpdateProductByIdService,
};

// 6 - export handlers
export {
  ProductionPlanningCreateProductHandler,
  ProductionPlanningDeleteProductByIdHandler,
  ProductionPlanningFindProductByIdHandler,
  ProductionPlanningFindProductHandler,
  ProductionPlanningGetProductsHandler,
  ProductionPlanningPaginateProductsHandler,
  ProductionPlanningUpdateProductByIdHandler,
};

export const ProductionPlanningProductHandlers = [
  ProductionPlanningCreateProductHandler,
  ProductionPlanningPaginateProductsHandler,
  ProductionPlanningGetProductsHandler,
  ProductionPlanningFindProductByIdHandler,
  ProductionPlanningFindProductHandler,
  ProductionPlanningUpdateProductByIdHandler,
  ProductionPlanningDeleteProductByIdHandler,
];

export const ProductionPlanningProductServices = [
  ProductionPlanningCreateProductService,
  ProductionPlanningPaginateProductsService,
  ProductionPlanningGetProductsService,
  ProductionPlanningFindProductService,
  ProductionPlanningFindProductByIdService,
  ProductionPlanningUpdateProductByIdService,
  ProductionPlanningDeleteProductByIdService,
];
