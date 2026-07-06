/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateWatchlistItemDto } from './dto/gap-finder-create-watchlist-item.dto';
export { GapFinderUpdateWatchlistItemByIdDto } from './dto/gap-finder-update-watchlist-item-by-id.dto';
export { GapFinderUpdateWatchlistItemsDto } from './dto/gap-finder-update-watchlist-items.dto';
export { GapFinderWatchlistItemDto } from './dto/gap-finder-watchlist-item.dto';

// 2 - export controllers
export {
  GapFinderCreateWatchlistItemController,
  GapFinderCreateWatchlistItemsController,
  GapFinderDeleteWatchlistItemByIdController,
  GapFinderDeleteWatchlistItemsController,
  GapFinderFindWatchlistItemByIdController,
  GapFinderFindWatchlistItemController,
  GapFinderGetWatchlistItemsController,
  GapFinderPaginateWatchlistItemsController,
  GapFinderUpdateWatchlistItemByIdController,
  GapFinderUpdateWatchlistItemsController,
};

// 3 - export resolvers
export {
  GapFinderCreateWatchlistItemResolver,
  GapFinderCreateWatchlistItemsResolver,
  GapFinderDeleteWatchlistItemByIdResolver,
  GapFinderDeleteWatchlistItemsResolver,
  GapFinderFindWatchlistItemByIdResolver,
  GapFinderFindWatchlistItemResolver,
  GapFinderGetWatchlistItemsResolver,
  GapFinderPaginateWatchlistItemsResolver,
  GapFinderUpdateWatchlistItemByIdResolver,
  GapFinderUpdateWatchlistItemsResolver,
};

// 4 - import controllers
import { GapFinderCreateWatchlistItemController } from './controllers/gap-finder-create-watchlist-item.controller';
import { GapFinderCreateWatchlistItemsController } from './controllers/gap-finder-create-watchlist-items.controller';
import { GapFinderDeleteWatchlistItemByIdController } from './controllers/gap-finder-delete-watchlist-item-by-id.controller';
import { GapFinderDeleteWatchlistItemsController } from './controllers/gap-finder-delete-watchlist-items.controller';
import { GapFinderFindWatchlistItemByIdController } from './controllers/gap-finder-find-watchlist-item-by-id.controller';
import { GapFinderFindWatchlistItemController } from './controllers/gap-finder-find-watchlist-item.controller';
import { GapFinderGetWatchlistItemsController } from './controllers/gap-finder-get-watchlist-items.controller';
import { GapFinderPaginateWatchlistItemsController } from './controllers/gap-finder-paginate-watchlist-items.controller';
import { GapFinderUpdateWatchlistItemByIdController } from './controllers/gap-finder-update-watchlist-item-by-id.controller';
import { GapFinderUpdateWatchlistItemsController } from './controllers/gap-finder-update-watchlist-items.controller';

// 5 - import resolvers
import { GapFinderCreateWatchlistItemResolver } from './resolvers/gap-finder-create-watchlist-item.resolver';
import { GapFinderCreateWatchlistItemsResolver } from './resolvers/gap-finder-create-watchlist-items.resolver';
import { GapFinderDeleteWatchlistItemByIdResolver } from './resolvers/gap-finder-delete-watchlist-item-by-id.resolver';
import { GapFinderDeleteWatchlistItemsResolver } from './resolvers/gap-finder-delete-watchlist-items.resolver';
import { GapFinderFindWatchlistItemByIdResolver } from './resolvers/gap-finder-find-watchlist-item-by-id.resolver';
import { GapFinderFindWatchlistItemResolver } from './resolvers/gap-finder-find-watchlist-item.resolver';
import { GapFinderGetWatchlistItemsResolver } from './resolvers/gap-finder-get-watchlist-items.resolver';
import { GapFinderPaginateWatchlistItemsResolver } from './resolvers/gap-finder-paginate-watchlist-items.resolver';
import { GapFinderUpdateWatchlistItemByIdResolver } from './resolvers/gap-finder-update-watchlist-item-by-id.resolver';
import { GapFinderUpdateWatchlistItemsResolver } from './resolvers/gap-finder-update-watchlist-items.resolver';

export const GapFinderWatchlistItemApiControllers = [
  GapFinderCreateWatchlistItemController,
  GapFinderCreateWatchlistItemsController,
  GapFinderPaginateWatchlistItemsController,
  GapFinderGetWatchlistItemsController,
  GapFinderFindWatchlistItemByIdController,
  GapFinderFindWatchlistItemController,
  GapFinderUpdateWatchlistItemByIdController,
  GapFinderUpdateWatchlistItemsController,
  GapFinderDeleteWatchlistItemByIdController,
  GapFinderDeleteWatchlistItemsController,
];

export const GapFinderWatchlistItemApiResolvers = [
  GapFinderCreateWatchlistItemResolver,
  GapFinderCreateWatchlistItemsResolver,
  GapFinderPaginateWatchlistItemsResolver,
  GapFinderGetWatchlistItemsResolver,
  GapFinderFindWatchlistItemByIdResolver,
  GapFinderFindWatchlistItemResolver,
  GapFinderUpdateWatchlistItemByIdResolver,
  GapFinderUpdateWatchlistItemsResolver,
  GapFinderDeleteWatchlistItemByIdResolver,
  GapFinderDeleteWatchlistItemsResolver,
];
