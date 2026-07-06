/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleBacktestRunRepository } from './infrastructure/drizzle/gap-finder-drizzle-backtest-run.repository';
export { gapFinderBacktestRunTable } from './infrastructure/drizzle/gap-finder-drizzle-backtest-run.schema';

// 5 - import services
import { GapFinderCreateBacktestRunService } from './application/create/gap-finder-create-backtest-run.service';
import { GapFinderCreateBacktestRunsService } from './application/create/gap-finder-create-backtest-runs.service';
import { GapFinderDeleteBacktestRunByIdService } from './application/delete/gap-finder-delete-backtest-run-by-id.service';
import { GapFinderDeleteBacktestRunsService } from './application/delete/gap-finder-delete-backtest-runs.service';
import { GapFinderFindBacktestRunByIdService } from './application/find/gap-finder-find-backtest-run-by-id.service';
import { GapFinderFindBacktestRunService } from './application/find/gap-finder-find-backtest-run.service';
import { GapFinderGetBacktestRunsService } from './application/get/gap-finder-get-backtest-runs.service';
import { GapFinderPaginateBacktestRunsService } from './application/paginate/gap-finder-paginate-backtest-runs.service';
import { GapFinderUpdateBacktestRunByIdService } from './application/update/gap-finder-update-backtest-run-by-id.service';
import { GapFinderUpdateBacktestRunsService } from './application/update/gap-finder-update-backtest-runs.service';

// 6 - import handlers
import { GapFinderCreateBacktestRunHandler } from './application/create/gap-finder-create-backtest-run.handler';
import { GapFinderCreateBacktestRunsHandler } from './application/create/gap-finder-create-backtest-runs.handler';
import { GapFinderDeleteBacktestRunByIdHandler } from './application/delete/gap-finder-delete-backtest-run-by-id.handler';
import { GapFinderDeleteBacktestRunsHandler } from './application/delete/gap-finder-delete-backtest-runs.handler';
import { GapFinderFindBacktestRunByIdHandler } from './application/find/gap-finder-find-backtest-run-by-id.handler';
import { GapFinderFindBacktestRunHandler } from './application/find/gap-finder-find-backtest-run.handler';
import { GapFinderGetBacktestRunsHandler } from './application/get/gap-finder-get-backtest-runs.handler';
import { GapFinderPaginateBacktestRunsHandler } from './application/paginate/gap-finder-paginate-backtest-runs.handler';
import { GapFinderUpdateBacktestRunByIdHandler } from './application/update/gap-finder-update-backtest-run-by-id.handler';
import { GapFinderUpdateBacktestRunsHandler } from './application/update/gap-finder-update-backtest-runs.handler';

// 3 - export services
export {
  GapFinderCreateBacktestRunService,
  GapFinderCreateBacktestRunsService,
  GapFinderDeleteBacktestRunByIdService,
  GapFinderDeleteBacktestRunsService,
  GapFinderFindBacktestRunByIdService,
  GapFinderFindBacktestRunService,
  GapFinderGetBacktestRunsService,
  GapFinderPaginateBacktestRunsService,
  GapFinderUpdateBacktestRunByIdService,
  GapFinderUpdateBacktestRunsService,
};
// 4 - export handlers
export {
  GapFinderCreateBacktestRunHandler,
  GapFinderCreateBacktestRunsHandler,
  GapFinderDeleteBacktestRunByIdHandler,
  GapFinderDeleteBacktestRunsHandler,
  GapFinderFindBacktestRunByIdHandler,
  GapFinderFindBacktestRunHandler,
  GapFinderGetBacktestRunsHandler,
  GapFinderPaginateBacktestRunsHandler,
  GapFinderUpdateBacktestRunByIdHandler,
  GapFinderUpdateBacktestRunsHandler,
};

export const GapFinderBacktestRunHandlers = [
  GapFinderCreateBacktestRunHandler,
  GapFinderCreateBacktestRunsHandler,
  GapFinderPaginateBacktestRunsHandler,
  GapFinderGetBacktestRunsHandler,
  GapFinderFindBacktestRunByIdHandler,
  GapFinderFindBacktestRunHandler,
  GapFinderUpdateBacktestRunByIdHandler,
  GapFinderUpdateBacktestRunsHandler,
  GapFinderDeleteBacktestRunByIdHandler,
  GapFinderDeleteBacktestRunsHandler,
];

export const GapFinderBacktestRunServices = [
  GapFinderCreateBacktestRunService,
  GapFinderCreateBacktestRunsService,
  GapFinderPaginateBacktestRunsService,
  GapFinderGetBacktestRunsService,
  GapFinderFindBacktestRunService,
  GapFinderFindBacktestRunByIdService,
  GapFinderUpdateBacktestRunByIdService,
  GapFinderUpdateBacktestRunsService,
  GapFinderDeleteBacktestRunByIdService,
  GapFinderDeleteBacktestRunsService,
];
