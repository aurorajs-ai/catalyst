/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { BillerDrizzlePromotionRepository } from './infrastructure/drizzle/biller-drizzle-promotion.repository';
export { billerPromotionTable } from './infrastructure/drizzle/biller-drizzle-promotion.schema';

// 3 - import services
import { BillerCreatePromotionService } from './application/create/biller-create-promotion.service';
import { BillerCreatePromotionsService } from './application/create/biller-create-promotions.service';
import { BillerDeletePromotionByIdService } from './application/delete/biller-delete-promotion-by-id.service';
import { BillerDeletePromotionsService } from './application/delete/biller-delete-promotions.service';
import { BillerFindPromotionByIdService } from './application/find/biller-find-promotion-by-id.service';
import { BillerFindPromotionService } from './application/find/biller-find-promotion.service';
import { BillerGetPromotionsService } from './application/get/biller-get-promotions.service';
import { BillerPaginatePromotionsService } from './application/paginate/biller-paginate-promotions.service';
import { BillerUpdatePromotionByIdService } from './application/update/biller-update-promotion-by-id.service';
import { BillerUpdatePromotionsService } from './application/update/biller-update-promotions.service';

// 4 - import handlers
import { BillerCreatePromotionHandler } from './application/create/biller-create-promotion.handler';
import { BillerCreatePromotionsHandler } from './application/create/biller-create-promotions.handler';
import { BillerDeletePromotionByIdHandler } from './application/delete/biller-delete-promotion-by-id.handler';
import { BillerDeletePromotionsHandler } from './application/delete/biller-delete-promotions.handler';
import { BillerFindPromotionByIdHandler } from './application/find/biller-find-promotion-by-id.handler';
import { BillerFindPromotionHandler } from './application/find/biller-find-promotion.handler';
import { BillerGetPromotionsHandler } from './application/get/biller-get-promotions.handler';
import { BillerPaginatePromotionsHandler } from './application/paginate/biller-paginate-promotions.handler';
import { BillerUpdatePromotionByIdHandler } from './application/update/biller-update-promotion-by-id.handler';
import { BillerUpdatePromotionsHandler } from './application/update/biller-update-promotions.handler';

// 5 - export services
export {
  BillerCreatePromotionService,
  BillerCreatePromotionsService,
  BillerDeletePromotionByIdService,
  BillerDeletePromotionsService,
  BillerFindPromotionByIdService,
  BillerFindPromotionService,
  BillerGetPromotionsService,
  BillerPaginatePromotionsService,
  BillerUpdatePromotionByIdService,
  BillerUpdatePromotionsService,
};

// 6 - export handlers
export {
  BillerCreatePromotionHandler,
  BillerCreatePromotionsHandler,
  BillerDeletePromotionByIdHandler,
  BillerDeletePromotionsHandler,
  BillerFindPromotionByIdHandler,
  BillerFindPromotionHandler,
  BillerGetPromotionsHandler,
  BillerPaginatePromotionsHandler,
  BillerUpdatePromotionByIdHandler,
  BillerUpdatePromotionsHandler,
};

export const BillerPromotionHandlers = [
  BillerCreatePromotionHandler,
  BillerCreatePromotionsHandler,
  BillerPaginatePromotionsHandler,
  BillerGetPromotionsHandler,
  BillerFindPromotionByIdHandler,
  BillerFindPromotionHandler,
  BillerUpdatePromotionByIdHandler,
  BillerUpdatePromotionsHandler,
  BillerDeletePromotionByIdHandler,
  BillerDeletePromotionsHandler,
];

export const BillerPromotionServices = [
  BillerCreatePromotionService,
  BillerCreatePromotionsService,
  BillerPaginatePromotionsService,
  BillerGetPromotionsService,
  BillerFindPromotionService,
  BillerFindPromotionByIdService,
  BillerUpdatePromotionByIdService,
  BillerUpdatePromotionsService,
  BillerDeletePromotionByIdService,
  BillerDeletePromotionsService,
];
