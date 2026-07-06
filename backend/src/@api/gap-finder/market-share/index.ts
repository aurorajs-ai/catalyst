/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateMarketShareDto } from './dto/gap-finder-create-market-share.dto';
export { GapFinderMarketShareDto } from './dto/gap-finder-market-share.dto';
export { GapFinderUpdateMarketShareByIdDto } from './dto/gap-finder-update-market-share-by-id.dto';
export { GapFinderUpdateMarketSharesDto } from './dto/gap-finder-update-market-shares.dto';

// 2 - export controllers
export {
  GapFinderCreateMarketShareController,
  GapFinderCreateMarketSharesController,
  GapFinderDeleteMarketShareByIdController,
  GapFinderDeleteMarketSharesController,
  GapFinderFindMarketShareByIdController,
  GapFinderFindMarketShareController,
  GapFinderGetMarketSharesController,
  GapFinderPaginateMarketSharesController,
  GapFinderUpdateMarketShareByIdController,
  GapFinderUpdateMarketSharesController,
};

// 3 - export resolvers
export {
  GapFinderCreateMarketShareResolver,
  GapFinderCreateMarketSharesResolver,
  GapFinderDeleteMarketShareByIdResolver,
  GapFinderDeleteMarketSharesResolver,
  GapFinderFindMarketShareByIdResolver,
  GapFinderFindMarketShareResolver,
  GapFinderGetMarketSharesResolver,
  GapFinderPaginateMarketSharesResolver,
  GapFinderUpdateMarketShareByIdResolver,
  GapFinderUpdateMarketSharesResolver,
};

// 4 - import controllers
import { GapFinderCreateMarketShareController } from './controllers/gap-finder-create-market-share.controller';
import { GapFinderCreateMarketSharesController } from './controllers/gap-finder-create-market-shares.controller';
import { GapFinderDeleteMarketShareByIdController } from './controllers/gap-finder-delete-market-share-by-id.controller';
import { GapFinderDeleteMarketSharesController } from './controllers/gap-finder-delete-market-shares.controller';
import { GapFinderFindMarketShareByIdController } from './controllers/gap-finder-find-market-share-by-id.controller';
import { GapFinderFindMarketShareController } from './controllers/gap-finder-find-market-share.controller';
import { GapFinderGetMarketSharesController } from './controllers/gap-finder-get-market-shares.controller';
import { GapFinderPaginateMarketSharesController } from './controllers/gap-finder-paginate-market-shares.controller';
import { GapFinderUpdateMarketShareByIdController } from './controllers/gap-finder-update-market-share-by-id.controller';
import { GapFinderUpdateMarketSharesController } from './controllers/gap-finder-update-market-shares.controller';

// 5 - import resolvers
import { GapFinderCreateMarketShareResolver } from './resolvers/gap-finder-create-market-share.resolver';
import { GapFinderCreateMarketSharesResolver } from './resolvers/gap-finder-create-market-shares.resolver';
import { GapFinderDeleteMarketShareByIdResolver } from './resolvers/gap-finder-delete-market-share-by-id.resolver';
import { GapFinderDeleteMarketSharesResolver } from './resolvers/gap-finder-delete-market-shares.resolver';
import { GapFinderFindMarketShareByIdResolver } from './resolvers/gap-finder-find-market-share-by-id.resolver';
import { GapFinderFindMarketShareResolver } from './resolvers/gap-finder-find-market-share.resolver';
import { GapFinderGetMarketSharesResolver } from './resolvers/gap-finder-get-market-shares.resolver';
import { GapFinderPaginateMarketSharesResolver } from './resolvers/gap-finder-paginate-market-shares.resolver';
import { GapFinderUpdateMarketShareByIdResolver } from './resolvers/gap-finder-update-market-share-by-id.resolver';
import { GapFinderUpdateMarketSharesResolver } from './resolvers/gap-finder-update-market-shares.resolver';

export const GapFinderMarketShareApiControllers = [
  GapFinderCreateMarketShareController,
  GapFinderCreateMarketSharesController,
  GapFinderPaginateMarketSharesController,
  GapFinderGetMarketSharesController,
  GapFinderFindMarketShareByIdController,
  GapFinderFindMarketShareController,
  GapFinderUpdateMarketShareByIdController,
  GapFinderUpdateMarketSharesController,
  GapFinderDeleteMarketShareByIdController,
  GapFinderDeleteMarketSharesController,
];

export const GapFinderMarketShareApiResolvers = [
  GapFinderCreateMarketShareResolver,
  GapFinderCreateMarketSharesResolver,
  GapFinderPaginateMarketSharesResolver,
  GapFinderGetMarketSharesResolver,
  GapFinderFindMarketShareByIdResolver,
  GapFinderFindMarketShareResolver,
  GapFinderUpdateMarketShareByIdResolver,
  GapFinderUpdateMarketSharesResolver,
  GapFinderDeleteMarketShareByIdResolver,
  GapFinderDeleteMarketSharesResolver,
];
