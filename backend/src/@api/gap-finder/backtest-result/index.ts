/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderBacktestResultDto } from './dto/gap-finder-backtest-result.dto';
export { GapFinderCreateBacktestResultDto } from './dto/gap-finder-create-backtest-result.dto';
export { GapFinderUpdateBacktestResultByIdDto } from './dto/gap-finder-update-backtest-result-by-id.dto';
export { GapFinderUpdateBacktestResultsDto } from './dto/gap-finder-update-backtest-results.dto';

// 2 - export controllers
export {
  GapFinderCreateBacktestResultController,
  GapFinderDeleteBacktestResultByIdController,
  GapFinderDeleteBacktestResultsController,
  GapFinderFindBacktestResultByIdController,
  GapFinderFindBacktestResultController,
  GapFinderGetBacktestResultsController,
  GapFinderPaginateBacktestResultsController,
  GapFinderUpdateBacktestResultByIdController,
};

// 3 - export resolvers
export {
  GapFinderCreateBacktestResultResolver,
  GapFinderDeleteBacktestResultByIdResolver,
  GapFinderDeleteBacktestResultsResolver,
  GapFinderFindBacktestResultByIdResolver,
  GapFinderFindBacktestResultResolver,
  GapFinderGetBacktestResultsResolver,
  GapFinderPaginateBacktestResultsResolver,
  GapFinderUpdateBacktestResultByIdResolver,
};

// 4 - import controllers
import { GapFinderCreateBacktestResultController } from './controllers/gap-finder-create-backtest-result.controller';
import { GapFinderDeleteBacktestResultByIdController } from './controllers/gap-finder-delete-backtest-result-by-id.controller';
import { GapFinderDeleteBacktestResultsController } from './controllers/gap-finder-delete-backtest-results.controller';
import { GapFinderFindBacktestResultByIdController } from './controllers/gap-finder-find-backtest-result-by-id.controller';
import { GapFinderFindBacktestResultController } from './controllers/gap-finder-find-backtest-result.controller';
import { GapFinderGetBacktestResultsController } from './controllers/gap-finder-get-backtest-results.controller';
import { GapFinderPaginateBacktestResultsController } from './controllers/gap-finder-paginate-backtest-results.controller';
import { GapFinderUpdateBacktestResultByIdController } from './controllers/gap-finder-update-backtest-result-by-id.controller';

// 5 - import resolvers
import { GapFinderCreateBacktestResultResolver } from './resolvers/gap-finder-create-backtest-result.resolver';
import { GapFinderDeleteBacktestResultByIdResolver } from './resolvers/gap-finder-delete-backtest-result-by-id.resolver';
import { GapFinderDeleteBacktestResultsResolver } from './resolvers/gap-finder-delete-backtest-results.resolver';
import { GapFinderFindBacktestResultByIdResolver } from './resolvers/gap-finder-find-backtest-result-by-id.resolver';
import { GapFinderFindBacktestResultResolver } from './resolvers/gap-finder-find-backtest-result.resolver';
import { GapFinderGetBacktestResultsResolver } from './resolvers/gap-finder-get-backtest-results.resolver';
import { GapFinderPaginateBacktestResultsResolver } from './resolvers/gap-finder-paginate-backtest-results.resolver';
import { GapFinderUpdateBacktestResultByIdResolver } from './resolvers/gap-finder-update-backtest-result-by-id.resolver';

export const GapFinderBacktestResultApiControllers = [
  GapFinderCreateBacktestResultController,
  GapFinderPaginateBacktestResultsController,
  GapFinderGetBacktestResultsController,
  GapFinderFindBacktestResultByIdController,
  GapFinderFindBacktestResultController,
  GapFinderUpdateBacktestResultByIdController,
  GapFinderDeleteBacktestResultByIdController,
  GapFinderDeleteBacktestResultsController,
];

export const GapFinderBacktestResultApiResolvers = [
  GapFinderCreateBacktestResultResolver,
  GapFinderPaginateBacktestResultsResolver,
  GapFinderGetBacktestResultsResolver,
  GapFinderFindBacktestResultByIdResolver,
  GapFinderFindBacktestResultResolver,
  GapFinderUpdateBacktestResultByIdResolver,
  GapFinderDeleteBacktestResultByIdResolver,
  GapFinderDeleteBacktestResultsResolver,
];
