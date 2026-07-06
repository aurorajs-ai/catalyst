/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateStudyDto } from './dto/gap-finder-create-study.dto';
export { GapFinderStudyDto } from './dto/gap-finder-study.dto';
export { GapFinderUpdateStudiesDto } from './dto/gap-finder-update-studies.dto';
export { GapFinderUpdateStudyByIdDto } from './dto/gap-finder-update-study-by-id.dto';

// 2 - export controllers
export {
  GapFinderCreateStudiesController,
  GapFinderCreateStudyController,
  GapFinderDeleteStudiesController,
  GapFinderDeleteStudyByIdController,
  GapFinderFindStudyByIdController,
  GapFinderFindStudyController,
  GapFinderGetStudiesController,
  GapFinderPaginateStudiesController,
  GapFinderUpdateStudiesController,
  GapFinderUpdateStudyByIdController,
};

// 3 - export resolvers
export {
  GapFinderCreateStudiesResolver,
  GapFinderCreateStudyResolver,
  GapFinderDeleteStudiesResolver,
  GapFinderDeleteStudyByIdResolver,
  GapFinderFindStudyByIdResolver,
  GapFinderFindStudyResolver,
  GapFinderGetStudiesResolver,
  GapFinderPaginateStudiesResolver,
  GapFinderUpdateStudiesResolver,
  GapFinderUpdateStudyByIdResolver,
};

// 4 - import controllers
import { GapFinderCreateStudiesController } from './controllers/gap-finder-create-studies.controller';
import { GapFinderCreateStudyController } from './controllers/gap-finder-create-study.controller';
import { GapFinderDeleteStudiesController } from './controllers/gap-finder-delete-studies.controller';
import { GapFinderDeleteStudyByIdController } from './controllers/gap-finder-delete-study-by-id.controller';
import { GapFinderFindStudyByIdController } from './controllers/gap-finder-find-study-by-id.controller';
import { GapFinderFindStudyController } from './controllers/gap-finder-find-study.controller';
import { GapFinderGetStudiesController } from './controllers/gap-finder-get-studies.controller';
import { GapFinderPaginateStudiesController } from './controllers/gap-finder-paginate-studies.controller';
import { GapFinderUpdateStudiesController } from './controllers/gap-finder-update-studies.controller';
import { GapFinderUpdateStudyByIdController } from './controllers/gap-finder-update-study-by-id.controller';

// 5 - import resolvers
import { GapFinderCreateStudiesResolver } from './resolvers/gap-finder-create-studies.resolver';
import { GapFinderCreateStudyResolver } from './resolvers/gap-finder-create-study.resolver';
import { GapFinderDeleteStudiesResolver } from './resolvers/gap-finder-delete-studies.resolver';
import { GapFinderDeleteStudyByIdResolver } from './resolvers/gap-finder-delete-study-by-id.resolver';
import { GapFinderFindStudyByIdResolver } from './resolvers/gap-finder-find-study-by-id.resolver';
import { GapFinderFindStudyResolver } from './resolvers/gap-finder-find-study.resolver';
import { GapFinderGetStudiesResolver } from './resolvers/gap-finder-get-studies.resolver';
import { GapFinderPaginateStudiesResolver } from './resolvers/gap-finder-paginate-studies.resolver';
import { GapFinderUpdateStudiesResolver } from './resolvers/gap-finder-update-studies.resolver';
import { GapFinderUpdateStudyByIdResolver } from './resolvers/gap-finder-update-study-by-id.resolver';

export const GapFinderStudyApiControllers = [
  GapFinderCreateStudyController,
  GapFinderCreateStudiesController,
  GapFinderPaginateStudiesController,
  GapFinderGetStudiesController,
  GapFinderFindStudyByIdController,
  GapFinderFindStudyController,
  GapFinderUpdateStudyByIdController,
  GapFinderUpdateStudiesController,
  GapFinderDeleteStudyByIdController,
  GapFinderDeleteStudiesController,
];

export const GapFinderStudyApiResolvers = [
  GapFinderCreateStudyResolver,
  GapFinderCreateStudiesResolver,
  GapFinderPaginateStudiesResolver,
  GapFinderGetStudiesResolver,
  GapFinderFindStudyByIdResolver,
  GapFinderFindStudyResolver,
  GapFinderUpdateStudyByIdResolver,
  GapFinderUpdateStudiesResolver,
  GapFinderDeleteStudyByIdResolver,
  GapFinderDeleteStudiesResolver,
];
