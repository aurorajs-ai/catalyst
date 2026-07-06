/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateFxRateDto } from './dto/gap-finder-create-fx-rate.dto';
export { GapFinderFxRateDto } from './dto/gap-finder-fx-rate.dto';
export { GapFinderUpdateFxRateByIdDto } from './dto/gap-finder-update-fx-rate-by-id.dto';
export { GapFinderUpdateFxRatesDto } from './dto/gap-finder-update-fx-rates.dto';

// 2 - export controllers
export {
  GapFinderCreateFxRateController,
  GapFinderCreateFxRatesController,
  GapFinderDeleteFxRateByIdController,
  GapFinderDeleteFxRatesController,
  GapFinderFindFxRateByIdController,
  GapFinderFindFxRateController,
  GapFinderGetFxRatesController,
  GapFinderPaginateFxRatesController,
  GapFinderUpdateFxRateByIdController,
  GapFinderUpdateFxRatesController,
};

// 3 - export resolvers
export {
  GapFinderCreateFxRateResolver,
  GapFinderCreateFxRatesResolver,
  GapFinderDeleteFxRateByIdResolver,
  GapFinderDeleteFxRatesResolver,
  GapFinderFindFxRateByIdResolver,
  GapFinderFindFxRateResolver,
  GapFinderGetFxRatesResolver,
  GapFinderPaginateFxRatesResolver,
  GapFinderUpdateFxRateByIdResolver,
  GapFinderUpdateFxRatesResolver,
};

// 4 - import controllers
import { GapFinderCreateFxRateController } from './controllers/gap-finder-create-fx-rate.controller';
import { GapFinderCreateFxRatesController } from './controllers/gap-finder-create-fx-rates.controller';
import { GapFinderDeleteFxRateByIdController } from './controllers/gap-finder-delete-fx-rate-by-id.controller';
import { GapFinderDeleteFxRatesController } from './controllers/gap-finder-delete-fx-rates.controller';
import { GapFinderFindFxRateByIdController } from './controllers/gap-finder-find-fx-rate-by-id.controller';
import { GapFinderFindFxRateController } from './controllers/gap-finder-find-fx-rate.controller';
import { GapFinderGetFxRatesController } from './controllers/gap-finder-get-fx-rates.controller';
import { GapFinderPaginateFxRatesController } from './controllers/gap-finder-paginate-fx-rates.controller';
import { GapFinderUpdateFxRateByIdController } from './controllers/gap-finder-update-fx-rate-by-id.controller';
import { GapFinderUpdateFxRatesController } from './controllers/gap-finder-update-fx-rates.controller';

// 5 - import resolvers
import { GapFinderCreateFxRateResolver } from './resolvers/gap-finder-create-fx-rate.resolver';
import { GapFinderCreateFxRatesResolver } from './resolvers/gap-finder-create-fx-rates.resolver';
import { GapFinderDeleteFxRateByIdResolver } from './resolvers/gap-finder-delete-fx-rate-by-id.resolver';
import { GapFinderDeleteFxRatesResolver } from './resolvers/gap-finder-delete-fx-rates.resolver';
import { GapFinderFindFxRateByIdResolver } from './resolvers/gap-finder-find-fx-rate-by-id.resolver';
import { GapFinderFindFxRateResolver } from './resolvers/gap-finder-find-fx-rate.resolver';
import { GapFinderGetFxRatesResolver } from './resolvers/gap-finder-get-fx-rates.resolver';
import { GapFinderPaginateFxRatesResolver } from './resolvers/gap-finder-paginate-fx-rates.resolver';
import { GapFinderUpdateFxRateByIdResolver } from './resolvers/gap-finder-update-fx-rate-by-id.resolver';
import { GapFinderUpdateFxRatesResolver } from './resolvers/gap-finder-update-fx-rates.resolver';

export const GapFinderFxRateApiControllers = [
  GapFinderCreateFxRateController,
  GapFinderCreateFxRatesController,
  GapFinderPaginateFxRatesController,
  GapFinderGetFxRatesController,
  GapFinderFindFxRateByIdController,
  GapFinderFindFxRateController,
  GapFinderUpdateFxRateByIdController,
  GapFinderUpdateFxRatesController,
  GapFinderDeleteFxRateByIdController,
  GapFinderDeleteFxRatesController,
];

export const GapFinderFxRateApiResolvers = [
  GapFinderCreateFxRateResolver,
  GapFinderCreateFxRatesResolver,
  GapFinderPaginateFxRatesResolver,
  GapFinderGetFxRatesResolver,
  GapFinderFindFxRateByIdResolver,
  GapFinderFindFxRateResolver,
  GapFinderUpdateFxRateByIdResolver,
  GapFinderUpdateFxRatesResolver,
  GapFinderDeleteFxRateByIdResolver,
  GapFinderDeleteFxRatesResolver,
];
