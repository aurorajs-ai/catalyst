/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleWatchlistItemRepository } from './infrastructure/drizzle/gap-finder-drizzle-watchlist-item.repository';
export { gapFinderWatchlistItemTable } from './infrastructure/drizzle/gap-finder-drizzle-watchlist-item.schema';

// 3 - export services
export {
  GapFinderCreateWatchlistItemService,
  GapFinderCreateWatchlistItemsService,
  GapFinderDeleteWatchlistItemByIdService,
  GapFinderDeleteWatchlistItemsService,
  GapFinderFindWatchlistItemByIdService,
  GapFinderFindWatchlistItemService,
  GapFinderGetWatchlistItemsService,
  GapFinderPaginateWatchlistItemsService,
  GapFinderUpdateWatchlistItemByIdService,
  GapFinderUpdateWatchlistItemsService,
};

// 4 - export handlers
export {
  GapFinderCreateWatchlistItemHandler,
  GapFinderCreateWatchlistItemsHandler,
  GapFinderDeleteWatchlistItemByIdHandler,
  GapFinderDeleteWatchlistItemsHandler,
  GapFinderFindWatchlistItemByIdHandler,
  GapFinderFindWatchlistItemHandler,
  GapFinderGetWatchlistItemsHandler,
  GapFinderPaginateWatchlistItemsHandler,
  GapFinderUpdateWatchlistItemByIdHandler,
  GapFinderUpdateWatchlistItemsHandler,
};

// 5 - import services
import { GapFinderCreateWatchlistItemService } from './application/create/gap-finder-create-watchlist-item.service';
import { GapFinderCreateWatchlistItemsService } from './application/create/gap-finder-create-watchlist-items.service';
import { GapFinderDeleteWatchlistItemByIdService } from './application/delete/gap-finder-delete-watchlist-item-by-id.service';
import { GapFinderDeleteWatchlistItemsService } from './application/delete/gap-finder-delete-watchlist-items.service';
import { GapFinderFindWatchlistItemByIdService } from './application/find/gap-finder-find-watchlist-item-by-id.service';
import { GapFinderFindWatchlistItemService } from './application/find/gap-finder-find-watchlist-item.service';
import { GapFinderGetWatchlistItemsService } from './application/get/gap-finder-get-watchlist-items.service';
import { GapFinderPaginateWatchlistItemsService } from './application/paginate/gap-finder-paginate-watchlist-items.service';
import { GapFinderUpdateWatchlistItemByIdService } from './application/update/gap-finder-update-watchlist-item-by-id.service';
import { GapFinderUpdateWatchlistItemsService } from './application/update/gap-finder-update-watchlist-items.service';

// 6 - import handlers
import { GapFinderCreateWatchlistItemHandler } from './application/create/gap-finder-create-watchlist-item.handler';
import { GapFinderCreateWatchlistItemsHandler } from './application/create/gap-finder-create-watchlist-items.handler';
import { GapFinderDeleteWatchlistItemByIdHandler } from './application/delete/gap-finder-delete-watchlist-item-by-id.handler';
import { GapFinderDeleteWatchlistItemsHandler } from './application/delete/gap-finder-delete-watchlist-items.handler';
import { GapFinderFindWatchlistItemByIdHandler } from './application/find/gap-finder-find-watchlist-item-by-id.handler';
import { GapFinderFindWatchlistItemHandler } from './application/find/gap-finder-find-watchlist-item.handler';
import { GapFinderGetWatchlistItemsHandler } from './application/get/gap-finder-get-watchlist-items.handler';
import { GapFinderPaginateWatchlistItemsHandler } from './application/paginate/gap-finder-paginate-watchlist-items.handler';
import { GapFinderUpdateWatchlistItemByIdHandler } from './application/update/gap-finder-update-watchlist-item-by-id.handler';
import { GapFinderUpdateWatchlistItemsHandler } from './application/update/gap-finder-update-watchlist-items.handler';

export const GapFinderWatchlistItemHandlers = [
  GapFinderCreateWatchlistItemHandler,
  GapFinderCreateWatchlistItemsHandler,
  GapFinderPaginateWatchlistItemsHandler,
  GapFinderGetWatchlistItemsHandler,
  GapFinderFindWatchlistItemByIdHandler,
  GapFinderFindWatchlistItemHandler,
  GapFinderUpdateWatchlistItemByIdHandler,
  GapFinderUpdateWatchlistItemsHandler,
  GapFinderDeleteWatchlistItemByIdHandler,
  GapFinderDeleteWatchlistItemsHandler,
];

export const GapFinderWatchlistItemServices = [
  GapFinderCreateWatchlistItemService,
  GapFinderCreateWatchlistItemsService,
  GapFinderPaginateWatchlistItemsService,
  GapFinderGetWatchlistItemsService,
  GapFinderFindWatchlistItemService,
  GapFinderFindWatchlistItemByIdService,
  GapFinderUpdateWatchlistItemByIdService,
  GapFinderUpdateWatchlistItemsService,
  GapFinderDeleteWatchlistItemByIdService,
  GapFinderDeleteWatchlistItemsService,
];
