/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzlePositionRepository } from './infrastructure/drizzle/gap-finder-drizzle-position.repository';
export { gapFinderPositionTable } from './infrastructure/drizzle/gap-finder-drizzle-position.schema';



// 5 - import services
import { GapFinderCreatePositionService } from './application/create/gap-finder-create-position.service';
import { GapFinderCreatePositionsService } from './application/create/gap-finder-create-positions.service';
import { GapFinderDeletePositionByIdService } from './application/delete/gap-finder-delete-position-by-id.service';
import { GapFinderDeletePositionsService } from './application/delete/gap-finder-delete-positions.service';
import { GapFinderFindPositionByIdService } from './application/find/gap-finder-find-position-by-id.service';
import { GapFinderFindPositionService } from './application/find/gap-finder-find-position.service';
import { GapFinderGetPositionsService } from './application/get/gap-finder-get-positions.service';
import { GapFinderPaginatePositionsService } from './application/paginate/gap-finder-paginate-positions.service';
import { GapFinderUpdatePositionByIdService } from './application/update/gap-finder-update-position-by-id.service';
import { GapFinderUpdatePositionsService } from './application/update/gap-finder-update-positions.service';

// 6 - import handlers
import { GapFinderCreatePositionHandler } from './application/create/gap-finder-create-position.handler';
import { GapFinderCreatePositionsHandler } from './application/create/gap-finder-create-positions.handler';
import { GapFinderDeletePositionByIdHandler } from './application/delete/gap-finder-delete-position-by-id.handler';
import { GapFinderDeletePositionsHandler } from './application/delete/gap-finder-delete-positions.handler';
import { GapFinderFindPositionByIdHandler } from './application/find/gap-finder-find-position-by-id.handler';
import { GapFinderFindPositionHandler } from './application/find/gap-finder-find-position.handler';
import { GapFinderGetPositionsHandler } from './application/get/gap-finder-get-positions.handler';
import { GapFinderPaginatePositionsHandler } from './application/paginate/gap-finder-paginate-positions.handler';
import { GapFinderUpdatePositionByIdHandler } from './application/update/gap-finder-update-position-by-id.handler';
import { GapFinderUpdatePositionsHandler } from './application/update/gap-finder-update-positions.handler';

// 3 - export services
export {
  GapFinderCreatePositionService,
  GapFinderCreatePositionsService,
  GapFinderDeletePositionByIdService,
  GapFinderDeletePositionsService,
  GapFinderFindPositionByIdService,
  GapFinderFindPositionService,
  GapFinderGetPositionsService,
  GapFinderPaginatePositionsService,
  GapFinderUpdatePositionByIdService,
  GapFinderUpdatePositionsService,
};
// 4 - export handlers
export {
  GapFinderCreatePositionHandler,
  GapFinderCreatePositionsHandler,
  GapFinderDeletePositionByIdHandler,
  GapFinderDeletePositionsHandler,
  GapFinderFindPositionByIdHandler,
  GapFinderFindPositionHandler,
  GapFinderGetPositionsHandler,
  GapFinderPaginatePositionsHandler,
  GapFinderUpdatePositionByIdHandler,
  GapFinderUpdatePositionsHandler,
};

export const GapFinderPositionHandlers = [
  GapFinderCreatePositionHandler,
  GapFinderCreatePositionsHandler,
  GapFinderPaginatePositionsHandler,
  GapFinderGetPositionsHandler,
  GapFinderFindPositionByIdHandler,
  GapFinderFindPositionHandler,
  GapFinderUpdatePositionByIdHandler,
  GapFinderUpdatePositionsHandler,
  GapFinderDeletePositionByIdHandler,
  GapFinderDeletePositionsHandler,
];

export const GapFinderPositionServices = [
  GapFinderCreatePositionService,
  GapFinderCreatePositionsService,
  GapFinderPaginatePositionsService,
  GapFinderGetPositionsService,
  GapFinderFindPositionService,
  GapFinderFindPositionByIdService,
  GapFinderUpdatePositionByIdService,
  GapFinderUpdatePositionsService,
  GapFinderDeletePositionByIdService,
  GapFinderDeletePositionsService,
];
