/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleHistoricalPriceRepository } from './infrastructure/drizzle/gap-finder-drizzle-historical-price.repository';
export { gapFinderHistoricalPriceTable } from './infrastructure/drizzle/gap-finder-drizzle-historical-price.schema';

// 3 - export services
export {
  GapFinderCreateHistoricalPriceService,
  GapFinderCreateHistoricalPricesService,
  GapFinderDeleteHistoricalPriceByIdService,
  GapFinderDeleteHistoricalPricesService,
  GapFinderFindHistoricalPriceByIdService,
  GapFinderFindHistoricalPriceService,
  GapFinderGetHistoricalPricesService,
  GapFinderPaginateHistoricalPricesService,
  GapFinderUpdateHistoricalPriceByIdService,
  GapFinderUpdateHistoricalPricesService,
};

// 4 - export handlers
export {
  GapFinderCreateHistoricalPriceHandler,
  GapFinderCreateHistoricalPricesHandler,
  GapFinderDeleteHistoricalPriceByIdHandler,
  GapFinderDeleteHistoricalPricesHandler,
  GapFinderFindHistoricalPriceByIdHandler,
  GapFinderFindHistoricalPriceHandler,
  GapFinderGetHistoricalPricesHandler,
  GapFinderPaginateHistoricalPricesHandler,
  GapFinderUpdateHistoricalPriceByIdHandler,
  GapFinderUpdateHistoricalPricesHandler,
};

// 5 - import services
import { GapFinderCreateHistoricalPriceService } from './application/create/gap-finder-create-historical-price.service';
import { GapFinderCreateHistoricalPricesService } from './application/create/gap-finder-create-historical-prices.service';
import { GapFinderDeleteHistoricalPriceByIdService } from './application/delete/gap-finder-delete-historical-price-by-id.service';
import { GapFinderDeleteHistoricalPricesService } from './application/delete/gap-finder-delete-historical-prices.service';
import { GapFinderFindHistoricalPriceByIdService } from './application/find/gap-finder-find-historical-price-by-id.service';
import { GapFinderFindHistoricalPriceService } from './application/find/gap-finder-find-historical-price.service';
import { GapFinderGetHistoricalPricesService } from './application/get/gap-finder-get-historical-prices.service';
import { GapFinderPaginateHistoricalPricesService } from './application/paginate/gap-finder-paginate-historical-prices.service';
import { GapFinderUpdateHistoricalPriceByIdService } from './application/update/gap-finder-update-historical-price-by-id.service';
import { GapFinderUpdateHistoricalPricesService } from './application/update/gap-finder-update-historical-prices.service';

// 6 - import handlers
import { GapFinderCreateHistoricalPriceHandler } from './application/create/gap-finder-create-historical-price.handler';
import { GapFinderCreateHistoricalPricesHandler } from './application/create/gap-finder-create-historical-prices.handler';
import { GapFinderDeleteHistoricalPriceByIdHandler } from './application/delete/gap-finder-delete-historical-price-by-id.handler';
import { GapFinderDeleteHistoricalPricesHandler } from './application/delete/gap-finder-delete-historical-prices.handler';
import { GapFinderFindHistoricalPriceByIdHandler } from './application/find/gap-finder-find-historical-price-by-id.handler';
import { GapFinderFindHistoricalPriceHandler } from './application/find/gap-finder-find-historical-price.handler';
import { GapFinderGetHistoricalPricesHandler } from './application/get/gap-finder-get-historical-prices.handler';
import { GapFinderPaginateHistoricalPricesHandler } from './application/paginate/gap-finder-paginate-historical-prices.handler';
import { GapFinderUpdateHistoricalPriceByIdHandler } from './application/update/gap-finder-update-historical-price-by-id.handler';
import { GapFinderUpdateHistoricalPricesHandler } from './application/update/gap-finder-update-historical-prices.handler';

export const GapFinderHistoricalPriceHandlers = [
  GapFinderCreateHistoricalPriceHandler,
  GapFinderCreateHistoricalPricesHandler,
  GapFinderPaginateHistoricalPricesHandler,
  GapFinderGetHistoricalPricesHandler,
  GapFinderFindHistoricalPriceByIdHandler,
  GapFinderFindHistoricalPriceHandler,
  GapFinderUpdateHistoricalPriceByIdHandler,
  GapFinderUpdateHistoricalPricesHandler,
  GapFinderDeleteHistoricalPriceByIdHandler,
  GapFinderDeleteHistoricalPricesHandler,
];

export const GapFinderHistoricalPriceServices = [
  GapFinderCreateHistoricalPriceService,
  GapFinderCreateHistoricalPricesService,
  GapFinderPaginateHistoricalPricesService,
  GapFinderGetHistoricalPricesService,
  GapFinderFindHistoricalPriceService,
  GapFinderFindHistoricalPriceByIdService,
  GapFinderUpdateHistoricalPriceByIdService,
  GapFinderUpdateHistoricalPricesService,
  GapFinderDeleteHistoricalPriceByIdService,
  GapFinderDeleteHistoricalPricesService,
];
