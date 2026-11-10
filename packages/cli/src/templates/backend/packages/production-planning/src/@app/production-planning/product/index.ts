/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ProductionPlanningDrizzleProductRepository } from './infrastructure/drizzle/production-planning-drizzle-product.repository.js';
export { productionPlanningProductTable } from './infrastructure/drizzle/production-planning-drizzle-product.schema.js';

// 3 - import services
import { ProductionPlanningCreateProductService } from './application/create/production-planning-create-product.service.js';
import { ProductionPlanningDeleteProductByIdService } from './application/delete/production-planning-delete-product-by-id.service.js';
import { ProductionPlanningFindProductByIdService } from './application/find/production-planning-find-product-by-id.service.js';
import { ProductionPlanningFindProductService } from './application/find/production-planning-find-product.service.js';
import { ProductionPlanningGetProductsService } from './application/get/production-planning-get-products.service.js';
import { ProductionPlanningPaginateProductsService } from './application/paginate/production-planning-paginate-products.service.js';
import { ProductionPlanningUpdateProductByIdService } from './application/update/production-planning-update-product-by-id.service.js';

// 4 - import handlers
import { ProductionPlanningCreateProductHandler } from './application/create/production-planning-create-product.handler.js';
import { ProductionPlanningDeleteProductByIdHandler } from './application/delete/production-planning-delete-product-by-id.handler.js';
import { ProductionPlanningFindProductByIdHandler } from './application/find/production-planning-find-product-by-id.handler.js';
import { ProductionPlanningFindProductHandler } from './application/find/production-planning-find-product.handler.js';
import { ProductionPlanningGetProductsHandler } from './application/get/production-planning-get-products.handler.js';
import { ProductionPlanningPaginateProductsHandler } from './application/paginate/production-planning-paginate-products.handler.js';
import { ProductionPlanningUpdateProductByIdHandler } from './application/update/production-planning-update-product-by-id.handler.js';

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
