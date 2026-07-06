/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateStudyRunDto } from './dto/gap-finder-create-study-run.dto';
export { GapFinderStudyRunDto } from './dto/gap-finder-study-run.dto';
export { GapFinderUpdateStudyRunByIdDto } from './dto/gap-finder-update-study-run-by-id.dto';
export { GapFinderUpdateStudyRunsDto } from './dto/gap-finder-update-study-runs.dto';

// 2 - export controllers
export {
  GapFinderCreateStudyRunController,
  GapFinderCreateStudyRunsController,
  GapFinderDeleteStudyRunByIdController,
  GapFinderDeleteStudyRunsController,
  GapFinderFindStudyRunByIdController,
  GapFinderFindStudyRunController,
  GapFinderGetStudyRunsController,
  GapFinderPaginateStudyRunsController,
  GapFinderUpdateStudyRunByIdController,
  GapFinderUpdateStudyRunsController,
};

// 3 - export resolvers
export {
  GapFinderCreateStudyRunResolver,
  GapFinderCreateStudyRunsResolver,
  GapFinderDeleteStudyRunByIdResolver,
  GapFinderDeleteStudyRunsResolver,
  GapFinderFindStudyRunByIdResolver,
  GapFinderFindStudyRunResolver,
  GapFinderGetStudyRunsResolver,
  GapFinderPaginateStudyRunsResolver,
  GapFinderUpdateStudyRunByIdResolver,
  GapFinderUpdateStudyRunsResolver,
};

// 4 - import controllers
import { GapFinderCreateStudyRunController } from './controllers/gap-finder-create-study-run.controller';
import { GapFinderCreateStudyRunsController } from './controllers/gap-finder-create-study-runs.controller';
import { GapFinderDeleteStudyRunByIdController } from './controllers/gap-finder-delete-study-run-by-id.controller';
import { GapFinderDeleteStudyRunsController } from './controllers/gap-finder-delete-study-runs.controller';
import { GapFinderFindStudyRunByIdController } from './controllers/gap-finder-find-study-run-by-id.controller';
import { GapFinderFindStudyRunController } from './controllers/gap-finder-find-study-run.controller';
import { GapFinderGetStudyRunsController } from './controllers/gap-finder-get-study-runs.controller';
import { GapFinderPaginateStudyRunsController } from './controllers/gap-finder-paginate-study-runs.controller';
import { GapFinderUpdateStudyRunByIdController } from './controllers/gap-finder-update-study-run-by-id.controller';
import { GapFinderUpdateStudyRunsController } from './controllers/gap-finder-update-study-runs.controller';

// 5 - import resolvers
import { GapFinderCreateStudyRunResolver } from './resolvers/gap-finder-create-study-run.resolver';
import { GapFinderCreateStudyRunsResolver } from './resolvers/gap-finder-create-study-runs.resolver';
import { GapFinderDeleteStudyRunByIdResolver } from './resolvers/gap-finder-delete-study-run-by-id.resolver';
import { GapFinderDeleteStudyRunsResolver } from './resolvers/gap-finder-delete-study-runs.resolver';
import { GapFinderFindStudyRunByIdResolver } from './resolvers/gap-finder-find-study-run-by-id.resolver';
import { GapFinderFindStudyRunResolver } from './resolvers/gap-finder-find-study-run.resolver';
import { GapFinderGetStudyRunsResolver } from './resolvers/gap-finder-get-study-runs.resolver';
import { GapFinderPaginateStudyRunsResolver } from './resolvers/gap-finder-paginate-study-runs.resolver';
import { GapFinderUpdateStudyRunByIdResolver } from './resolvers/gap-finder-update-study-run-by-id.resolver';
import { GapFinderUpdateStudyRunsResolver } from './resolvers/gap-finder-update-study-runs.resolver';

export const GapFinderStudyRunApiControllers = [
  GapFinderCreateStudyRunController,
  GapFinderCreateStudyRunsController,
  GapFinderPaginateStudyRunsController,
  GapFinderGetStudyRunsController,
  GapFinderFindStudyRunByIdController,
  GapFinderFindStudyRunController,
  GapFinderUpdateStudyRunByIdController,
  GapFinderUpdateStudyRunsController,
  GapFinderDeleteStudyRunByIdController,
  GapFinderDeleteStudyRunsController,
];

export const GapFinderStudyRunApiResolvers = [
  GapFinderCreateStudyRunResolver,
  GapFinderCreateStudyRunsResolver,
  GapFinderPaginateStudyRunsResolver,
  GapFinderGetStudyRunsResolver,
  GapFinderFindStudyRunByIdResolver,
  GapFinderFindStudyRunResolver,
  GapFinderUpdateStudyRunByIdResolver,
  GapFinderUpdateStudyRunsResolver,
  GapFinderDeleteStudyRunByIdResolver,
  GapFinderDeleteStudyRunsResolver,
];
