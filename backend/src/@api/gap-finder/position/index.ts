/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreatePositionDto } from './dto/gap-finder-create-position.dto';
export { GapFinderPositionDto } from './dto/gap-finder-position.dto';
export { GapFinderUpdatePositionByIdDto } from './dto/gap-finder-update-position-by-id.dto';
export { GapFinderUpdatePositionsDto } from './dto/gap-finder-update-positions.dto';

// 2 - export controllers
export {
  GapFinderCreatePositionController,
  GapFinderCreatePositionsController,
  GapFinderDeletePositionByIdController,
  GapFinderDeletePositionsController,
  GapFinderFindPositionByIdController,
  GapFinderFindPositionController,
  GapFinderGetPositionsController,
  GapFinderPaginatePositionsController,
  GapFinderUpdatePositionByIdController,
  GapFinderUpdatePositionsController,
};

// 3 - export resolvers
export {
  GapFinderCreatePositionResolver,
  GapFinderCreatePositionsResolver,
  GapFinderDeletePositionByIdResolver,
  GapFinderDeletePositionsResolver,
  GapFinderFindPositionByIdResolver,
  GapFinderFindPositionResolver,
  GapFinderGetPositionsResolver,
  GapFinderPaginatePositionsResolver,
  GapFinderUpdatePositionByIdResolver,
  GapFinderUpdatePositionsResolver,
};

// 4 - import controllers
import { GapFinderCreatePositionController } from './controllers/gap-finder-create-position.controller';
import { GapFinderCreatePositionsController } from './controllers/gap-finder-create-positions.controller';
import { GapFinderDeletePositionByIdController } from './controllers/gap-finder-delete-position-by-id.controller';
import { GapFinderDeletePositionsController } from './controllers/gap-finder-delete-positions.controller';
import { GapFinderFindPositionByIdController } from './controllers/gap-finder-find-position-by-id.controller';
import { GapFinderFindPositionController } from './controllers/gap-finder-find-position.controller';
import { GapFinderGetPositionsController } from './controllers/gap-finder-get-positions.controller';
import { GapFinderPaginatePositionsController } from './controllers/gap-finder-paginate-positions.controller';
import { GapFinderUpdatePositionByIdController } from './controllers/gap-finder-update-position-by-id.controller';
import { GapFinderUpdatePositionsController } from './controllers/gap-finder-update-positions.controller';

// 5 - import resolvers
import { GapFinderCreatePositionResolver } from './resolvers/gap-finder-create-position.resolver';
import { GapFinderCreatePositionsResolver } from './resolvers/gap-finder-create-positions.resolver';
import { GapFinderDeletePositionByIdResolver } from './resolvers/gap-finder-delete-position-by-id.resolver';
import { GapFinderDeletePositionsResolver } from './resolvers/gap-finder-delete-positions.resolver';
import { GapFinderFindPositionByIdResolver } from './resolvers/gap-finder-find-position-by-id.resolver';
import { GapFinderFindPositionResolver } from './resolvers/gap-finder-find-position.resolver';
import { GapFinderGetPositionsResolver } from './resolvers/gap-finder-get-positions.resolver';
import { GapFinderPaginatePositionsResolver } from './resolvers/gap-finder-paginate-positions.resolver';
import { GapFinderUpdatePositionByIdResolver } from './resolvers/gap-finder-update-position-by-id.resolver';
import { GapFinderUpdatePositionsResolver } from './resolvers/gap-finder-update-positions.resolver';

export const GapFinderPositionApiControllers = [
  GapFinderCreatePositionController,
  GapFinderCreatePositionsController,
  GapFinderPaginatePositionsController,
  GapFinderGetPositionsController,
  GapFinderFindPositionByIdController,
  GapFinderFindPositionController,
  GapFinderUpdatePositionByIdController,
  GapFinderUpdatePositionsController,
  GapFinderDeletePositionByIdController,
  GapFinderDeletePositionsController,
];

export const GapFinderPositionApiResolvers = [
  GapFinderCreatePositionResolver,
  GapFinderCreatePositionsResolver,
  GapFinderPaginatePositionsResolver,
  GapFinderGetPositionsResolver,
  GapFinderFindPositionByIdResolver,
  GapFinderFindPositionResolver,
  GapFinderUpdatePositionByIdResolver,
  GapFinderUpdatePositionsResolver,
  GapFinderDeletePositionByIdResolver,
  GapFinderDeletePositionsResolver,
];
