/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderBacktestRunDto } from './dto/gap-finder-backtest-run.dto';
export { GapFinderCreateBacktestRunDto } from './dto/gap-finder-create-backtest-run.dto';
export { GapFinderUpdateBacktestRunByIdDto } from './dto/gap-finder-update-backtest-run-by-id.dto';
export { GapFinderUpdateBacktestRunsDto } from './dto/gap-finder-update-backtest-runs.dto';

// 2 - export controllers
export {
  GapFinderCreateBacktestRunController,
  GapFinderCreateBacktestRunsController,
  GapFinderDeleteBacktestRunByIdController,
  GapFinderDeleteBacktestRunsController,
  GapFinderFindBacktestRunByIdController,
  GapFinderFindBacktestRunController,
  GapFinderGetBacktestRunsController,
  GapFinderPaginateBacktestRunsController,
  GapFinderUpdateBacktestRunByIdController,
  GapFinderUpdateBacktestRunsController,
};

// 3 - export resolvers
export {
  GapFinderCreateBacktestRunResolver,
  GapFinderCreateBacktestRunsResolver,
  GapFinderDeleteBacktestRunByIdResolver,
  GapFinderDeleteBacktestRunsResolver,
  GapFinderFindBacktestRunByIdResolver,
  GapFinderFindBacktestRunResolver,
  GapFinderGetBacktestRunsResolver,
  GapFinderPaginateBacktestRunsResolver,
  GapFinderUpdateBacktestRunByIdResolver,
  GapFinderUpdateBacktestRunsResolver,
};

// 4 - import controllers
import { GapFinderCreateBacktestRunController } from './controllers/gap-finder-create-backtest-run.controller';
import { GapFinderCreateBacktestRunsController } from './controllers/gap-finder-create-backtest-runs.controller';
import { GapFinderDeleteBacktestRunByIdController } from './controllers/gap-finder-delete-backtest-run-by-id.controller';
import { GapFinderDeleteBacktestRunsController } from './controllers/gap-finder-delete-backtest-runs.controller';
import { GapFinderFindBacktestRunByIdController } from './controllers/gap-finder-find-backtest-run-by-id.controller';
import { GapFinderFindBacktestRunController } from './controllers/gap-finder-find-backtest-run.controller';
import { GapFinderGetBacktestRunsController } from './controllers/gap-finder-get-backtest-runs.controller';
import { GapFinderPaginateBacktestRunsController } from './controllers/gap-finder-paginate-backtest-runs.controller';
import { GapFinderUpdateBacktestRunByIdController } from './controllers/gap-finder-update-backtest-run-by-id.controller';
import { GapFinderUpdateBacktestRunsController } from './controllers/gap-finder-update-backtest-runs.controller';

// 5 - import resolvers
import { GapFinderCreateBacktestRunResolver } from './resolvers/gap-finder-create-backtest-run.resolver';
import { GapFinderCreateBacktestRunsResolver } from './resolvers/gap-finder-create-backtest-runs.resolver';
import { GapFinderDeleteBacktestRunByIdResolver } from './resolvers/gap-finder-delete-backtest-run-by-id.resolver';
import { GapFinderDeleteBacktestRunsResolver } from './resolvers/gap-finder-delete-backtest-runs.resolver';
import { GapFinderFindBacktestRunByIdResolver } from './resolvers/gap-finder-find-backtest-run-by-id.resolver';
import { GapFinderFindBacktestRunResolver } from './resolvers/gap-finder-find-backtest-run.resolver';
import { GapFinderGetBacktestRunsResolver } from './resolvers/gap-finder-get-backtest-runs.resolver';
import { GapFinderPaginateBacktestRunsResolver } from './resolvers/gap-finder-paginate-backtest-runs.resolver';
import { GapFinderUpdateBacktestRunByIdResolver } from './resolvers/gap-finder-update-backtest-run-by-id.resolver';
import { GapFinderUpdateBacktestRunsResolver } from './resolvers/gap-finder-update-backtest-runs.resolver';

export const GapFinderBacktestRunApiControllers = [
  GapFinderCreateBacktestRunController,
  GapFinderCreateBacktestRunsController,
  GapFinderPaginateBacktestRunsController,
  GapFinderGetBacktestRunsController,
  GapFinderFindBacktestRunByIdController,
  GapFinderFindBacktestRunController,
  GapFinderUpdateBacktestRunByIdController,
  GapFinderUpdateBacktestRunsController,
  GapFinderDeleteBacktestRunByIdController,
  GapFinderDeleteBacktestRunsController,
];

export const GapFinderBacktestRunApiResolvers = [
  GapFinderCreateBacktestRunResolver,
  GapFinderCreateBacktestRunsResolver,
  GapFinderPaginateBacktestRunsResolver,
  GapFinderGetBacktestRunsResolver,
  GapFinderFindBacktestRunByIdResolver,
  GapFinderFindBacktestRunResolver,
  GapFinderUpdateBacktestRunByIdResolver,
  GapFinderUpdateBacktestRunsResolver,
  GapFinderDeleteBacktestRunByIdResolver,
  GapFinderDeleteBacktestRunsResolver,
];
