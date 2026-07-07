/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleMarketShareRepository } from './infrastructure/drizzle/gap-finder-drizzle-market-share.repository';
export { gapFinderMarketShareTable } from './infrastructure/drizzle/gap-finder-drizzle-market-share.schema';

// 3 - import services
import { GapFinderCreateMarketShareService } from './application/create/gap-finder-create-market-share.service';
import { GapFinderCreateMarketSharesService } from './application/create/gap-finder-create-market-shares.service';
import { GapFinderDeleteMarketShareByIdService } from './application/delete/gap-finder-delete-market-share-by-id.service';
import { GapFinderDeleteMarketSharesService } from './application/delete/gap-finder-delete-market-shares.service';
import { GapFinderFindMarketShareByIdService } from './application/find/gap-finder-find-market-share-by-id.service';
import { GapFinderFindMarketShareService } from './application/find/gap-finder-find-market-share.service';
import { GapFinderGetMarketSharesService } from './application/get/gap-finder-get-market-shares.service';
import { GapFinderPaginateMarketSharesService } from './application/paginate/gap-finder-paginate-market-shares.service';
import { GapFinderUpdateMarketShareByIdService } from './application/update/gap-finder-update-market-share-by-id.service';
import { GapFinderUpdateMarketSharesService } from './application/update/gap-finder-update-market-shares.service';

// 4 - import handlers
import { GapFinderCreateMarketShareHandler } from './application/create/gap-finder-create-market-share.handler';
import { GapFinderCreateMarketSharesHandler } from './application/create/gap-finder-create-market-shares.handler';
import { GapFinderDeleteMarketShareByIdHandler } from './application/delete/gap-finder-delete-market-share-by-id.handler';
import { GapFinderDeleteMarketSharesHandler } from './application/delete/gap-finder-delete-market-shares.handler';
import { GapFinderFindMarketShareByIdHandler } from './application/find/gap-finder-find-market-share-by-id.handler';
import { GapFinderFindMarketShareHandler } from './application/find/gap-finder-find-market-share.handler';
import { GapFinderGetMarketSharesHandler } from './application/get/gap-finder-get-market-shares.handler';
import { GapFinderPaginateMarketSharesHandler } from './application/paginate/gap-finder-paginate-market-shares.handler';
import { GapFinderUpdateMarketShareByIdHandler } from './application/update/gap-finder-update-market-share-by-id.handler';
import { GapFinderUpdateMarketSharesHandler } from './application/update/gap-finder-update-market-shares.handler';

export const GapFinderMarketShareHandlers = [
  GapFinderCreateMarketShareHandler,
  GapFinderCreateMarketSharesHandler,
  GapFinderPaginateMarketSharesHandler,
  GapFinderGetMarketSharesHandler,
  GapFinderFindMarketShareByIdHandler,
  GapFinderFindMarketShareHandler,
  GapFinderUpdateMarketShareByIdHandler,
  GapFinderUpdateMarketSharesHandler,
  GapFinderDeleteMarketShareByIdHandler,
  GapFinderDeleteMarketSharesHandler,
];

export const GapFinderMarketShareServices = [
  GapFinderCreateMarketShareService,
  GapFinderCreateMarketSharesService,
  GapFinderPaginateMarketSharesService,
  GapFinderGetMarketSharesService,
  GapFinderFindMarketShareService,
  GapFinderFindMarketShareByIdService,
  GapFinderUpdateMarketShareByIdService,
  GapFinderUpdateMarketSharesService,
  GapFinderDeleteMarketShareByIdService,
  GapFinderDeleteMarketSharesService,
];
// 5 - export services
export {
  GapFinderCreateMarketShareService,
  GapFinderCreateMarketSharesService,
  GapFinderDeleteMarketShareByIdService,
  GapFinderDeleteMarketSharesService,
  GapFinderFindMarketShareByIdService,
  GapFinderFindMarketShareService,
  GapFinderGetMarketSharesService,
  GapFinderPaginateMarketSharesService,
  GapFinderUpdateMarketShareByIdService,
  GapFinderUpdateMarketSharesService,
};

// 6 - export handlers
export {
  GapFinderCreateMarketShareHandler,
  GapFinderCreateMarketSharesHandler,
  GapFinderDeleteMarketShareByIdHandler,
  GapFinderDeleteMarketSharesHandler,
  GapFinderFindMarketShareByIdHandler,
  GapFinderFindMarketShareHandler,
  GapFinderGetMarketSharesHandler,
  GapFinderPaginateMarketSharesHandler,
  GapFinderUpdateMarketShareByIdHandler,
  GapFinderUpdateMarketSharesHandler,
};

