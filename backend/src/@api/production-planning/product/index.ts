/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateProductDto } from './dto/production-planning-create-product.dto';
export { ProductionPlanningProductDto } from './dto/production-planning-product.dto';
export { ProductionPlanningUpdateProductByIdDto } from './dto/production-planning-update-product-by-id.dto';
export { ProductionPlanningUpdateProductsDto } from './dto/production-planning-update-products.dto';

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
import { ProductionPlanningCreateProductController } from './controllers/production-planning-create-product.controller';
import { ProductionPlanningDeleteProductByIdController } from './controllers/production-planning-delete-product-by-id.controller';
import { ProductionPlanningFindProductByIdController } from './controllers/production-planning-find-product-by-id.controller';
import { ProductionPlanningFindProductController } from './controllers/production-planning-find-product.controller';
import { ProductionPlanningGetProductsController } from './controllers/production-planning-get-products.controller';
import { ProductionPlanningPaginateProductsController } from './controllers/production-planning-paginate-products.controller';
import { ProductionPlanningUpdateProductByIdController } from './controllers/production-planning-update-product-by-id.controller';

// 5 - import resolvers
import { ProductionPlanningCreateProductResolver } from './resolvers/production-planning-create-product.resolver';
import { ProductionPlanningDeleteProductByIdResolver } from './resolvers/production-planning-delete-product-by-id.resolver';
import { ProductionPlanningFindProductByIdResolver } from './resolvers/production-planning-find-product-by-id.resolver';
import { ProductionPlanningFindProductResolver } from './resolvers/production-planning-find-product.resolver';
import { ProductionPlanningGetProductsResolver } from './resolvers/production-planning-get-products.resolver';
import { ProductionPlanningPaginateProductsResolver } from './resolvers/production-planning-paginate-products.resolver';
import { ProductionPlanningUpdateProductByIdResolver } from './resolvers/production-planning-update-product-by-id.resolver';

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
