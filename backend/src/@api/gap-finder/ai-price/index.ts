/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderAiPriceDto } from './dto/gap-finder-ai-price.dto';
export { GapFinderCreateAiPriceDto } from './dto/gap-finder-create-ai-price.dto';
export { GapFinderUpdateAiPriceByIdDto } from './dto/gap-finder-update-ai-price-by-id.dto';
export { GapFinderUpdateAiPricesDto } from './dto/gap-finder-update-ai-prices.dto';

// 2 - export controllers
export {
  GapFinderCreateAiPriceController,
  GapFinderCreateAiPricesController,
  GapFinderDeleteAiPriceByIdController,
  GapFinderDeleteAiPricesController,
  GapFinderFindAiPriceByIdController,
  GapFinderFindAiPriceController,
  GapFinderGetAiPricesController,
  GapFinderPaginateAiPricesController,
  GapFinderUpdateAiPriceByIdController,
  GapFinderUpdateAiPricesController,
};

// 3 - export resolvers
export {
  GapFinderCreateAiPriceResolver,
  GapFinderCreateAiPricesResolver,
  GapFinderDeleteAiPriceByIdResolver,
  GapFinderDeleteAiPricesResolver,
  GapFinderFindAiPriceByIdResolver,
  GapFinderFindAiPriceResolver,
  GapFinderGetAiPricesResolver,
  GapFinderPaginateAiPricesResolver,
  GapFinderUpdateAiPriceByIdResolver,
  GapFinderUpdateAiPricesResolver,
};

// 4 - import controllers
import { GapFinderCreateAiPriceController } from './controllers/gap-finder-create-ai-price.controller';
import { GapFinderCreateAiPricesController } from './controllers/gap-finder-create-ai-prices.controller';
import { GapFinderDeleteAiPriceByIdController } from './controllers/gap-finder-delete-ai-price-by-id.controller';
import { GapFinderDeleteAiPricesController } from './controllers/gap-finder-delete-ai-prices.controller';
import { GapFinderFindAiPriceByIdController } from './controllers/gap-finder-find-ai-price-by-id.controller';
import { GapFinderFindAiPriceController } from './controllers/gap-finder-find-ai-price.controller';
import { GapFinderGetAiPricesController } from './controllers/gap-finder-get-ai-prices.controller';
import { GapFinderPaginateAiPricesController } from './controllers/gap-finder-paginate-ai-prices.controller';
import { GapFinderUpdateAiPriceByIdController } from './controllers/gap-finder-update-ai-price-by-id.controller';
import { GapFinderUpdateAiPricesController } from './controllers/gap-finder-update-ai-prices.controller';

// 5 - import resolvers
import { GapFinderCreateAiPriceResolver } from './resolvers/gap-finder-create-ai-price.resolver';
import { GapFinderCreateAiPricesResolver } from './resolvers/gap-finder-create-ai-prices.resolver';
import { GapFinderDeleteAiPriceByIdResolver } from './resolvers/gap-finder-delete-ai-price-by-id.resolver';
import { GapFinderDeleteAiPricesResolver } from './resolvers/gap-finder-delete-ai-prices.resolver';
import { GapFinderFindAiPriceByIdResolver } from './resolvers/gap-finder-find-ai-price-by-id.resolver';
import { GapFinderFindAiPriceResolver } from './resolvers/gap-finder-find-ai-price.resolver';
import { GapFinderGetAiPricesResolver } from './resolvers/gap-finder-get-ai-prices.resolver';
import { GapFinderPaginateAiPricesResolver } from './resolvers/gap-finder-paginate-ai-prices.resolver';
import { GapFinderUpdateAiPriceByIdResolver } from './resolvers/gap-finder-update-ai-price-by-id.resolver';
import { GapFinderUpdateAiPricesResolver } from './resolvers/gap-finder-update-ai-prices.resolver';

export const GapFinderAiPriceApiControllers = [
  GapFinderCreateAiPriceController,
  GapFinderCreateAiPricesController,
  GapFinderPaginateAiPricesController,
  GapFinderGetAiPricesController,
  GapFinderFindAiPriceByIdController,
  GapFinderFindAiPriceController,
  GapFinderUpdateAiPriceByIdController,
  GapFinderUpdateAiPricesController,
  GapFinderDeleteAiPriceByIdController,
  GapFinderDeleteAiPricesController,
];

export const GapFinderAiPriceApiResolvers = [
  GapFinderCreateAiPriceResolver,
  GapFinderCreateAiPricesResolver,
  GapFinderPaginateAiPricesResolver,
  GapFinderGetAiPricesResolver,
  GapFinderFindAiPriceByIdResolver,
  GapFinderFindAiPriceResolver,
  GapFinderUpdateAiPriceByIdResolver,
  GapFinderUpdateAiPricesResolver,
  GapFinderDeleteAiPriceByIdResolver,
  GapFinderDeleteAiPricesResolver,
];
