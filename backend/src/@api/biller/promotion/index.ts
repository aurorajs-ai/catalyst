/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
// 1 - export DTOs
export { BillerCreatePromotionDto } from './dto/biller-create-promotion.dto';
export { BillerPromotionDto } from './dto/biller-promotion.dto';
export { BillerUpdatePromotionByIdDto } from './dto/biller-update-promotion-by-id.dto';
export { BillerUpdatePromotionsDto } from './dto/biller-update-promotions.dto';

// 2 - export controllers
export {
  BillerCreatePromotionController,
  BillerCreatePromotionsController,
  BillerDeletePromotionByIdController,
  BillerDeletePromotionsController,
  BillerFindPromotionByIdController,
  BillerFindPromotionController,
  BillerGetPromotionsController,
  BillerPaginatePromotionsController,
  BillerUpdatePromotionByIdController,
  BillerUpdatePromotionsController,
};

// 3 - export resolvers
export {
  BillerCreatePromotionResolver,
  BillerCreatePromotionsResolver,
  BillerDeletePromotionByIdResolver,
  BillerDeletePromotionsResolver,
  BillerFindPromotionByIdResolver,
  BillerFindPromotionResolver,
  BillerGetPromotionsResolver,
  BillerPaginatePromotionsResolver,
  BillerUpdatePromotionByIdResolver,
  BillerUpdatePromotionsResolver,
};

// 4 - import controllers
import { BillerCreatePromotionController } from './controllers/biller-create-promotion.controller';
import { BillerCreatePromotionsController } from './controllers/biller-create-promotions.controller';
import { BillerDeletePromotionByIdController } from './controllers/biller-delete-promotion-by-id.controller';
import { BillerDeletePromotionsController } from './controllers/biller-delete-promotions.controller';
import { BillerFindPromotionByIdController } from './controllers/biller-find-promotion-by-id.controller';
import { BillerFindPromotionController } from './controllers/biller-find-promotion.controller';
import { BillerGetPromotionsController } from './controllers/biller-get-promotions.controller';
import { BillerPaginatePromotionsController } from './controllers/biller-paginate-promotions.controller';
import { BillerUpdatePromotionByIdController } from './controllers/biller-update-promotion-by-id.controller';
import { BillerUpdatePromotionsController } from './controllers/biller-update-promotions.controller';

// 5 - import resolvers
import { BillerCreatePromotionResolver } from './resolvers/biller-create-promotion.resolver';
import { BillerCreatePromotionsResolver } from './resolvers/biller-create-promotions.resolver';
import { BillerDeletePromotionByIdResolver } from './resolvers/biller-delete-promotion-by-id.resolver';
import { BillerDeletePromotionsResolver } from './resolvers/biller-delete-promotions.resolver';
import { BillerFindPromotionByIdResolver } from './resolvers/biller-find-promotion-by-id.resolver';
import { BillerFindPromotionResolver } from './resolvers/biller-find-promotion.resolver';
import { BillerGetPromotionsResolver } from './resolvers/biller-get-promotions.resolver';
import { BillerPaginatePromotionsResolver } from './resolvers/biller-paginate-promotions.resolver';
import { BillerUpdatePromotionByIdResolver } from './resolvers/biller-update-promotion-by-id.resolver';
import { BillerUpdatePromotionsResolver } from './resolvers/biller-update-promotions.resolver';

export const BillerPromotionApiControllers = [
  BillerCreatePromotionController,
  BillerCreatePromotionsController,
  BillerPaginatePromotionsController,
  BillerGetPromotionsController,
  BillerFindPromotionByIdController,
  BillerFindPromotionController,
  BillerUpdatePromotionByIdController,
  BillerUpdatePromotionsController,
  BillerDeletePromotionByIdController,
  BillerDeletePromotionsController,
];

export const BillerPromotionApiResolvers = [
  BillerCreatePromotionResolver,
  BillerCreatePromotionsResolver,
  BillerPaginatePromotionsResolver,
  BillerGetPromotionsResolver,
  BillerFindPromotionByIdResolver,
  BillerFindPromotionResolver,
  BillerUpdatePromotionByIdResolver,
  BillerUpdatePromotionsResolver,
  BillerDeletePromotionByIdResolver,
  BillerDeletePromotionsResolver,
];
