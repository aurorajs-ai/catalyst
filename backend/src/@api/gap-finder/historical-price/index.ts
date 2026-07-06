/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateHistoricalPriceDto } from './dto/gap-finder-create-historical-price.dto';
export { GapFinderHistoricalPriceDto } from './dto/gap-finder-historical-price.dto';
export { GapFinderUpdateHistoricalPriceByIdDto } from './dto/gap-finder-update-historical-price-by-id.dto';
export { GapFinderUpdateHistoricalPricesDto } from './dto/gap-finder-update-historical-prices.dto';

// 2 - export controllers
export {
  GapFinderCreateHistoricalPriceController,
  GapFinderCreateHistoricalPricesController,
  GapFinderDeleteHistoricalPriceByIdController,
  GapFinderDeleteHistoricalPricesController,
  GapFinderFindHistoricalPriceByIdController,
  GapFinderFindHistoricalPriceController,
  GapFinderGetHistoricalPricesController,
  GapFinderPaginateHistoricalPricesController,
  GapFinderUpdateHistoricalPriceByIdController,
  GapFinderUpdateHistoricalPricesController,
};

// 3 - export resolvers
export {
  GapFinderCreateHistoricalPriceResolver,
  GapFinderCreateHistoricalPricesResolver,
  GapFinderDeleteHistoricalPriceByIdResolver,
  GapFinderDeleteHistoricalPricesResolver,
  GapFinderFindHistoricalPriceByIdResolver,
  GapFinderFindHistoricalPriceResolver,
  GapFinderGetHistoricalPricesResolver,
  GapFinderPaginateHistoricalPricesResolver,
  GapFinderUpdateHistoricalPriceByIdResolver,
  GapFinderUpdateHistoricalPricesResolver,
};

// 4 - import controllers
import { GapFinderCreateHistoricalPriceController } from './controllers/gap-finder-create-historical-price.controller';
import { GapFinderCreateHistoricalPricesController } from './controllers/gap-finder-create-historical-prices.controller';
import { GapFinderDeleteHistoricalPriceByIdController } from './controllers/gap-finder-delete-historical-price-by-id.controller';
import { GapFinderDeleteHistoricalPricesController } from './controllers/gap-finder-delete-historical-prices.controller';
import { GapFinderFindHistoricalPriceByIdController } from './controllers/gap-finder-find-historical-price-by-id.controller';
import { GapFinderFindHistoricalPriceController } from './controllers/gap-finder-find-historical-price.controller';
import { GapFinderGetHistoricalPricesController } from './controllers/gap-finder-get-historical-prices.controller';
import { GapFinderPaginateHistoricalPricesController } from './controllers/gap-finder-paginate-historical-prices.controller';
import { GapFinderUpdateHistoricalPriceByIdController } from './controllers/gap-finder-update-historical-price-by-id.controller';
import { GapFinderUpdateHistoricalPricesController } from './controllers/gap-finder-update-historical-prices.controller';

// 5 - import resolvers
import { GapFinderCreateHistoricalPriceResolver } from './resolvers/gap-finder-create-historical-price.resolver';
import { GapFinderCreateHistoricalPricesResolver } from './resolvers/gap-finder-create-historical-prices.resolver';
import { GapFinderDeleteHistoricalPriceByIdResolver } from './resolvers/gap-finder-delete-historical-price-by-id.resolver';
import { GapFinderDeleteHistoricalPricesResolver } from './resolvers/gap-finder-delete-historical-prices.resolver';
import { GapFinderFindHistoricalPriceByIdResolver } from './resolvers/gap-finder-find-historical-price-by-id.resolver';
import { GapFinderFindHistoricalPriceResolver } from './resolvers/gap-finder-find-historical-price.resolver';
import { GapFinderGetHistoricalPricesResolver } from './resolvers/gap-finder-get-historical-prices.resolver';
import { GapFinderPaginateHistoricalPricesResolver } from './resolvers/gap-finder-paginate-historical-prices.resolver';
import { GapFinderUpdateHistoricalPriceByIdResolver } from './resolvers/gap-finder-update-historical-price-by-id.resolver';
import { GapFinderUpdateHistoricalPricesResolver } from './resolvers/gap-finder-update-historical-prices.resolver';

export const GapFinderHistoricalPriceApiControllers = [
  GapFinderCreateHistoricalPriceController,
  GapFinderCreateHistoricalPricesController,
  GapFinderPaginateHistoricalPricesController,
  GapFinderGetHistoricalPricesController,
  GapFinderFindHistoricalPriceByIdController,
  GapFinderFindHistoricalPriceController,
  GapFinderUpdateHistoricalPriceByIdController,
  GapFinderUpdateHistoricalPricesController,
  GapFinderDeleteHistoricalPriceByIdController,
  GapFinderDeleteHistoricalPricesController,
];

export const GapFinderHistoricalPriceApiResolvers = [
  GapFinderCreateHistoricalPriceResolver,
  GapFinderCreateHistoricalPricesResolver,
  GapFinderPaginateHistoricalPricesResolver,
  GapFinderGetHistoricalPricesResolver,
  GapFinderFindHistoricalPriceByIdResolver,
  GapFinderFindHistoricalPriceResolver,
  GapFinderUpdateHistoricalPriceByIdResolver,
  GapFinderUpdateHistoricalPricesResolver,
  GapFinderDeleteHistoricalPriceByIdResolver,
  GapFinderDeleteHistoricalPricesResolver,
];
