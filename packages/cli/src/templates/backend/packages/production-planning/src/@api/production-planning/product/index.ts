/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateProductDto } from './dto/production-planning-create-product.dto.js';
export { ProductionPlanningProductDto } from './dto/production-planning-product.dto.js';
export { ProductionPlanningUpdateProductByIdDto } from './dto/production-planning-update-product-by-id.dto.js';
export { ProductionPlanningUpdateProductsDto } from './dto/production-planning-update-products.dto.js';

// 2 - export controllers
export {
  ProductionPlanningCreateProductController,
  ProductionPlanningDeleteProductByIdController,
  ProductionPlanningFindProductByIdController,
  ProductionPlanningFindProductController,
  ProductionPlanningGetProductsController,
  ProductionPlanningPaginateProductsController,
  ProductionPlanningUpdateProductByIdController,
};

// 3 - export resolvers
export {
  ProductionPlanningCreateProductResolver,
  ProductionPlanningDeleteProductByIdResolver,
  ProductionPlanningFindProductByIdResolver,
  ProductionPlanningFindProductResolver,
  ProductionPlanningGetProductsResolver,
  ProductionPlanningPaginateProductsResolver,
  ProductionPlanningUpdateProductByIdResolver,
};

// 4 - import controllers
import { ProductionPlanningCreateProductController } from './controllers/production-planning-create-product.controller.js';
import { ProductionPlanningDeleteProductByIdController } from './controllers/production-planning-delete-product-by-id.controller.js';
import { ProductionPlanningFindProductByIdController } from './controllers/production-planning-find-product-by-id.controller.js';
import { ProductionPlanningFindProductController } from './controllers/production-planning-find-product.controller.js';
import { ProductionPlanningGetProductsController } from './controllers/production-planning-get-products.controller.js';
import { ProductionPlanningPaginateProductsController } from './controllers/production-planning-paginate-products.controller.js';
import { ProductionPlanningUpdateProductByIdController } from './controllers/production-planning-update-product-by-id.controller.js';

// 5 - import resolvers
import { ProductionPlanningCreateProductResolver } from './resolvers/production-planning-create-product.resolver.js';
import { ProductionPlanningDeleteProductByIdResolver } from './resolvers/production-planning-delete-product-by-id.resolver.js';
import { ProductionPlanningFindProductByIdResolver } from './resolvers/production-planning-find-product-by-id.resolver.js';
import { ProductionPlanningFindProductResolver } from './resolvers/production-planning-find-product.resolver.js';
import { ProductionPlanningGetProductsResolver } from './resolvers/production-planning-get-products.resolver.js';
import { ProductionPlanningPaginateProductsResolver } from './resolvers/production-planning-paginate-products.resolver.js';
import { ProductionPlanningUpdateProductByIdResolver } from './resolvers/production-planning-update-product-by-id.resolver.js';

export const ProductionPlanningProductApiControllers = [
  ProductionPlanningCreateProductController,
  ProductionPlanningPaginateProductsController,
  ProductionPlanningGetProductsController,
  ProductionPlanningFindProductByIdController,
  ProductionPlanningFindProductController,
  ProductionPlanningUpdateProductByIdController,
  ProductionPlanningDeleteProductByIdController,
];

export const ProductionPlanningProductApiResolvers = [
  ProductionPlanningCreateProductResolver,
  ProductionPlanningPaginateProductsResolver,
  ProductionPlanningGetProductsResolver,
  ProductionPlanningFindProductByIdResolver,
  ProductionPlanningFindProductResolver,
  ProductionPlanningUpdateProductByIdResolver,
  ProductionPlanningDeleteProductByIdResolver,
];
