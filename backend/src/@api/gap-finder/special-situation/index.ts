/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateSpecialSituationDto } from './dto/gap-finder-create-special-situation.dto';
export { GapFinderSpecialSituationDto } from './dto/gap-finder-special-situation.dto';
export { GapFinderUpdateSpecialSituationByIdDto } from './dto/gap-finder-update-special-situation-by-id.dto';
export { GapFinderUpdateSpecialSituationsDto } from './dto/gap-finder-update-special-situations.dto';

// 2 - export controllers
export {
  GapFinderCreateSpecialSituationController,
  GapFinderCreateSpecialSituationsController,
  GapFinderDeleteSpecialSituationByIdController,
  GapFinderDeleteSpecialSituationsController,
  GapFinderFindSpecialSituationByIdController,
  GapFinderFindSpecialSituationController,
  GapFinderGetSpecialSituationsController,
  GapFinderPaginateSpecialSituationsController,
  GapFinderUpdateSpecialSituationByIdController,
  GapFinderUpdateSpecialSituationsController,
};

// 3 - export resolvers
export {
  GapFinderCreateSpecialSituationResolver,
  GapFinderCreateSpecialSituationsResolver,
  GapFinderDeleteSpecialSituationByIdResolver,
  GapFinderDeleteSpecialSituationsResolver,
  GapFinderFindSpecialSituationByIdResolver,
  GapFinderFindSpecialSituationResolver,
  GapFinderGetSpecialSituationsResolver,
  GapFinderPaginateSpecialSituationsResolver,
  GapFinderUpdateSpecialSituationByIdResolver,
  GapFinderUpdateSpecialSituationsResolver,
};

// 4 - import controllers
import { GapFinderCreateSpecialSituationController } from './controllers/gap-finder-create-special-situation.controller';
import { GapFinderCreateSpecialSituationsController } from './controllers/gap-finder-create-special-situations.controller';
import { GapFinderDeleteSpecialSituationByIdController } from './controllers/gap-finder-delete-special-situation-by-id.controller';
import { GapFinderDeleteSpecialSituationsController } from './controllers/gap-finder-delete-special-situations.controller';
import { GapFinderFindSpecialSituationByIdController } from './controllers/gap-finder-find-special-situation-by-id.controller';
import { GapFinderFindSpecialSituationController } from './controllers/gap-finder-find-special-situation.controller';
import { GapFinderGetSpecialSituationsController } from './controllers/gap-finder-get-special-situations.controller';
import { GapFinderPaginateSpecialSituationsController } from './controllers/gap-finder-paginate-special-situations.controller';
import { GapFinderUpdateSpecialSituationByIdController } from './controllers/gap-finder-update-special-situation-by-id.controller';
import { GapFinderUpdateSpecialSituationsController } from './controllers/gap-finder-update-special-situations.controller';

// 5 - import resolvers
import { GapFinderCreateSpecialSituationResolver } from './resolvers/gap-finder-create-special-situation.resolver';
import { GapFinderCreateSpecialSituationsResolver } from './resolvers/gap-finder-create-special-situations.resolver';
import { GapFinderDeleteSpecialSituationByIdResolver } from './resolvers/gap-finder-delete-special-situation-by-id.resolver';
import { GapFinderDeleteSpecialSituationsResolver } from './resolvers/gap-finder-delete-special-situations.resolver';
import { GapFinderFindSpecialSituationByIdResolver } from './resolvers/gap-finder-find-special-situation-by-id.resolver';
import { GapFinderFindSpecialSituationResolver } from './resolvers/gap-finder-find-special-situation.resolver';
import { GapFinderGetSpecialSituationsResolver } from './resolvers/gap-finder-get-special-situations.resolver';
import { GapFinderPaginateSpecialSituationsResolver } from './resolvers/gap-finder-paginate-special-situations.resolver';
import { GapFinderUpdateSpecialSituationByIdResolver } from './resolvers/gap-finder-update-special-situation-by-id.resolver';
import { GapFinderUpdateSpecialSituationsResolver } from './resolvers/gap-finder-update-special-situations.resolver';

export const GapFinderSpecialSituationApiControllers = [
  GapFinderCreateSpecialSituationController,
  GapFinderCreateSpecialSituationsController,
  GapFinderPaginateSpecialSituationsController,
  GapFinderGetSpecialSituationsController,
  GapFinderFindSpecialSituationByIdController,
  GapFinderFindSpecialSituationController,
  GapFinderUpdateSpecialSituationByIdController,
  GapFinderUpdateSpecialSituationsController,
  GapFinderDeleteSpecialSituationByIdController,
  GapFinderDeleteSpecialSituationsController,
];

export const GapFinderSpecialSituationApiResolvers = [
  GapFinderCreateSpecialSituationResolver,
  GapFinderCreateSpecialSituationsResolver,
  GapFinderPaginateSpecialSituationsResolver,
  GapFinderGetSpecialSituationsResolver,
  GapFinderFindSpecialSituationByIdResolver,
  GapFinderFindSpecialSituationResolver,
  GapFinderUpdateSpecialSituationByIdResolver,
  GapFinderUpdateSpecialSituationsResolver,
  GapFinderDeleteSpecialSituationByIdResolver,
  GapFinderDeleteSpecialSituationsResolver,
];
