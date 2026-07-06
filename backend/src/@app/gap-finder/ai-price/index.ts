/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleAiPriceRepository } from './infrastructure/drizzle/gap-finder-drizzle-ai-price.repository';
export { gapFinderAiPriceTable } from './infrastructure/drizzle/gap-finder-drizzle-ai-price.schema';

// 3 - export services
export {
  GapFinderCreateAiPriceService,
  GapFinderCreateAiPricesService,
  GapFinderDeleteAiPriceByIdService,
  GapFinderDeleteAiPricesService,
  GapFinderFindAiPriceByIdService,
  GapFinderFindAiPriceService,
  GapFinderGetAiPricesService,
  GapFinderPaginateAiPricesService,
  GapFinderUpdateAiPriceByIdService,
  GapFinderUpdateAiPricesService,
};

// 4 - export handlers
export {
  GapFinderCreateAiPriceHandler,
  GapFinderCreateAiPricesHandler,
  GapFinderDeleteAiPriceByIdHandler,
  GapFinderDeleteAiPricesHandler,
  GapFinderFindAiPriceByIdHandler,
  GapFinderFindAiPriceHandler,
  GapFinderGetAiPricesHandler,
  GapFinderPaginateAiPricesHandler,
  GapFinderUpdateAiPriceByIdHandler,
  GapFinderUpdateAiPricesHandler,
};

// 5 - import services
import { GapFinderCreateAiPriceService } from './application/create/gap-finder-create-ai-price.service';
import { GapFinderCreateAiPricesService } from './application/create/gap-finder-create-ai-prices.service';
import { GapFinderDeleteAiPriceByIdService } from './application/delete/gap-finder-delete-ai-price-by-id.service';
import { GapFinderDeleteAiPricesService } from './application/delete/gap-finder-delete-ai-prices.service';
import { GapFinderFindAiPriceByIdService } from './application/find/gap-finder-find-ai-price-by-id.service';
import { GapFinderFindAiPriceService } from './application/find/gap-finder-find-ai-price.service';
import { GapFinderGetAiPricesService } from './application/get/gap-finder-get-ai-prices.service';
import { GapFinderPaginateAiPricesService } from './application/paginate/gap-finder-paginate-ai-prices.service';
import { GapFinderUpdateAiPriceByIdService } from './application/update/gap-finder-update-ai-price-by-id.service';
import { GapFinderUpdateAiPricesService } from './application/update/gap-finder-update-ai-prices.service';

// 6 - import handlers
import { GapFinderCreateAiPriceHandler } from './application/create/gap-finder-create-ai-price.handler';
import { GapFinderCreateAiPricesHandler } from './application/create/gap-finder-create-ai-prices.handler';
import { GapFinderDeleteAiPriceByIdHandler } from './application/delete/gap-finder-delete-ai-price-by-id.handler';
import { GapFinderDeleteAiPricesHandler } from './application/delete/gap-finder-delete-ai-prices.handler';
import { GapFinderFindAiPriceByIdHandler } from './application/find/gap-finder-find-ai-price-by-id.handler';
import { GapFinderFindAiPriceHandler } from './application/find/gap-finder-find-ai-price.handler';
import { GapFinderGetAiPricesHandler } from './application/get/gap-finder-get-ai-prices.handler';
import { GapFinderPaginateAiPricesHandler } from './application/paginate/gap-finder-paginate-ai-prices.handler';
import { GapFinderUpdateAiPriceByIdHandler } from './application/update/gap-finder-update-ai-price-by-id.handler';
import { GapFinderUpdateAiPricesHandler } from './application/update/gap-finder-update-ai-prices.handler';

export const GapFinderAiPriceHandlers = [
  GapFinderCreateAiPriceHandler,
  GapFinderCreateAiPricesHandler,
  GapFinderPaginateAiPricesHandler,
  GapFinderGetAiPricesHandler,
  GapFinderFindAiPriceByIdHandler,
  GapFinderFindAiPriceHandler,
  GapFinderUpdateAiPriceByIdHandler,
  GapFinderUpdateAiPricesHandler,
  GapFinderDeleteAiPriceByIdHandler,
  GapFinderDeleteAiPricesHandler,
];

export const GapFinderAiPriceServices = [
  GapFinderCreateAiPriceService,
  GapFinderCreateAiPricesService,
  GapFinderPaginateAiPricesService,
  GapFinderGetAiPricesService,
  GapFinderFindAiPriceService,
  GapFinderFindAiPriceByIdService,
  GapFinderUpdateAiPriceByIdService,
  GapFinderUpdateAiPricesService,
  GapFinderDeleteAiPriceByIdService,
  GapFinderDeleteAiPricesService,
];
