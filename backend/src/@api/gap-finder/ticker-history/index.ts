/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateTickerHistoryDto } from './dto/gap-finder-create-ticker-history.dto';
export { GapFinderTickerHistoryDto } from './dto/gap-finder-ticker-history.dto';
export { GapFinderUpdateTickerHistoriesDto } from './dto/gap-finder-update-ticker-histories.dto';
export { GapFinderUpdateTickerHistoryByIdDto } from './dto/gap-finder-update-ticker-history-by-id.dto';

// 2 - export controllers
export {
  GapFinderCreateTickerHistoriesController,
  GapFinderCreateTickerHistoryController,
  GapFinderDeleteTickerHistoriesController,
  GapFinderDeleteTickerHistoryByIdController,
  GapFinderFindTickerHistoryByIdController,
  GapFinderFindTickerHistoryController,
  GapFinderGetTickerHistoriesController,
  GapFinderPaginateTickerHistoriesController,
  GapFinderUpdateTickerHistoriesController,
  GapFinderUpdateTickerHistoryByIdController,
};

// 3 - export resolvers
export {
  GapFinderCreateTickerHistoriesResolver,
  GapFinderCreateTickerHistoryResolver,
  GapFinderDeleteTickerHistoriesResolver,
  GapFinderDeleteTickerHistoryByIdResolver,
  GapFinderFindTickerHistoryByIdResolver,
  GapFinderFindTickerHistoryResolver,
  GapFinderGetTickerHistoriesResolver,
  GapFinderPaginateTickerHistoriesResolver,
  GapFinderUpdateTickerHistoriesResolver,
  GapFinderUpdateTickerHistoryByIdResolver,
};

// 4 - import controllers
import { GapFinderCreateTickerHistoriesController } from './controllers/gap-finder-create-ticker-histories.controller';
import { GapFinderCreateTickerHistoryController } from './controllers/gap-finder-create-ticker-history.controller';
import { GapFinderDeleteTickerHistoriesController } from './controllers/gap-finder-delete-ticker-histories.controller';
import { GapFinderDeleteTickerHistoryByIdController } from './controllers/gap-finder-delete-ticker-history-by-id.controller';
import { GapFinderFindTickerHistoryByIdController } from './controllers/gap-finder-find-ticker-history-by-id.controller';
import { GapFinderFindTickerHistoryController } from './controllers/gap-finder-find-ticker-history.controller';
import { GapFinderGetTickerHistoriesController } from './controllers/gap-finder-get-ticker-histories.controller';
import { GapFinderPaginateTickerHistoriesController } from './controllers/gap-finder-paginate-ticker-histories.controller';
import { GapFinderUpdateTickerHistoriesController } from './controllers/gap-finder-update-ticker-histories.controller';
import { GapFinderUpdateTickerHistoryByIdController } from './controllers/gap-finder-update-ticker-history-by-id.controller';

// 5 - import resolvers
import { GapFinderCreateTickerHistoriesResolver } from './resolvers/gap-finder-create-ticker-histories.resolver';
import { GapFinderCreateTickerHistoryResolver } from './resolvers/gap-finder-create-ticker-history.resolver';
import { GapFinderDeleteTickerHistoriesResolver } from './resolvers/gap-finder-delete-ticker-histories.resolver';
import { GapFinderDeleteTickerHistoryByIdResolver } from './resolvers/gap-finder-delete-ticker-history-by-id.resolver';
import { GapFinderFindTickerHistoryByIdResolver } from './resolvers/gap-finder-find-ticker-history-by-id.resolver';
import { GapFinderFindTickerHistoryResolver } from './resolvers/gap-finder-find-ticker-history.resolver';
import { GapFinderGetTickerHistoriesResolver } from './resolvers/gap-finder-get-ticker-histories.resolver';
import { GapFinderPaginateTickerHistoriesResolver } from './resolvers/gap-finder-paginate-ticker-histories.resolver';
import { GapFinderUpdateTickerHistoriesResolver } from './resolvers/gap-finder-update-ticker-histories.resolver';
import { GapFinderUpdateTickerHistoryByIdResolver } from './resolvers/gap-finder-update-ticker-history-by-id.resolver';

export const GapFinderTickerHistoryApiControllers = [
  GapFinderCreateTickerHistoryController,
  GapFinderCreateTickerHistoriesController,
  GapFinderPaginateTickerHistoriesController,
  GapFinderGetTickerHistoriesController,
  GapFinderFindTickerHistoryByIdController,
  GapFinderFindTickerHistoryController,
  GapFinderUpdateTickerHistoryByIdController,
  GapFinderUpdateTickerHistoriesController,
  GapFinderDeleteTickerHistoryByIdController,
  GapFinderDeleteTickerHistoriesController,
];

export const GapFinderTickerHistoryApiResolvers = [
  GapFinderCreateTickerHistoryResolver,
  GapFinderCreateTickerHistoriesResolver,
  GapFinderPaginateTickerHistoriesResolver,
  GapFinderGetTickerHistoriesResolver,
  GapFinderFindTickerHistoryByIdResolver,
  GapFinderFindTickerHistoryResolver,
  GapFinderUpdateTickerHistoryByIdResolver,
  GapFinderUpdateTickerHistoriesResolver,
  GapFinderDeleteTickerHistoryByIdResolver,
  GapFinderDeleteTickerHistoriesResolver,
];
