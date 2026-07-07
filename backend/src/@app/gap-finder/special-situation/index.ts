/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleSpecialSituationRepository } from './infrastructure/drizzle/gap-finder-drizzle-special-situation.repository';
export { gapFinderSpecialSituationTable } from './infrastructure/drizzle/gap-finder-drizzle-special-situation.schema';

// 3 - import services
import { GapFinderCreateSpecialSituationService } from './application/create/gap-finder-create-special-situation.service';
import { GapFinderCreateSpecialSituationsService } from './application/create/gap-finder-create-special-situations.service';
import { GapFinderDeleteSpecialSituationByIdService } from './application/delete/gap-finder-delete-special-situation-by-id.service';
import { GapFinderDeleteSpecialSituationsService } from './application/delete/gap-finder-delete-special-situations.service';
import { GapFinderFindSpecialSituationByIdService } from './application/find/gap-finder-find-special-situation-by-id.service';
import { GapFinderFindSpecialSituationService } from './application/find/gap-finder-find-special-situation.service';
import { GapFinderGetSpecialSituationsService } from './application/get/gap-finder-get-special-situations.service';
import { GapFinderPaginateSpecialSituationsService } from './application/paginate/gap-finder-paginate-special-situations.service';
import { GapFinderUpdateSpecialSituationByIdService } from './application/update/gap-finder-update-special-situation-by-id.service';
import { GapFinderUpdateSpecialSituationsService } from './application/update/gap-finder-update-special-situations.service';

// 4 - import handlers
import { GapFinderCreateSpecialSituationHandler } from './application/create/gap-finder-create-special-situation.handler';
import { GapFinderCreateSpecialSituationsHandler } from './application/create/gap-finder-create-special-situations.handler';
import { GapFinderDeleteSpecialSituationByIdHandler } from './application/delete/gap-finder-delete-special-situation-by-id.handler';
import { GapFinderDeleteSpecialSituationsHandler } from './application/delete/gap-finder-delete-special-situations.handler';
import { GapFinderFindSpecialSituationByIdHandler } from './application/find/gap-finder-find-special-situation-by-id.handler';
import { GapFinderFindSpecialSituationHandler } from './application/find/gap-finder-find-special-situation.handler';
import { GapFinderGetSpecialSituationsHandler } from './application/get/gap-finder-get-special-situations.handler';
import { GapFinderPaginateSpecialSituationsHandler } from './application/paginate/gap-finder-paginate-special-situations.handler';
import { GapFinderUpdateSpecialSituationByIdHandler } from './application/update/gap-finder-update-special-situation-by-id.handler';
import { GapFinderUpdateSpecialSituationsHandler } from './application/update/gap-finder-update-special-situations.handler';

export const GapFinderSpecialSituationHandlers = [
  GapFinderCreateSpecialSituationHandler,
  GapFinderCreateSpecialSituationsHandler,
  GapFinderPaginateSpecialSituationsHandler,
  GapFinderGetSpecialSituationsHandler,
  GapFinderFindSpecialSituationByIdHandler,
  GapFinderFindSpecialSituationHandler,
  GapFinderUpdateSpecialSituationByIdHandler,
  GapFinderUpdateSpecialSituationsHandler,
  GapFinderDeleteSpecialSituationByIdHandler,
  GapFinderDeleteSpecialSituationsHandler,
];

export const GapFinderSpecialSituationServices = [
  GapFinderCreateSpecialSituationService,
  GapFinderCreateSpecialSituationsService,
  GapFinderPaginateSpecialSituationsService,
  GapFinderGetSpecialSituationsService,
  GapFinderFindSpecialSituationService,
  GapFinderFindSpecialSituationByIdService,
  GapFinderUpdateSpecialSituationByIdService,
  GapFinderUpdateSpecialSituationsService,
  GapFinderDeleteSpecialSituationByIdService,
  GapFinderDeleteSpecialSituationsService,
];
// 5 - export services
export {
  GapFinderCreateSpecialSituationService,
  GapFinderCreateSpecialSituationsService,
  GapFinderDeleteSpecialSituationByIdService,
  GapFinderDeleteSpecialSituationsService,
  GapFinderFindSpecialSituationByIdService,
  GapFinderFindSpecialSituationService,
  GapFinderGetSpecialSituationsService,
  GapFinderPaginateSpecialSituationsService,
  GapFinderUpdateSpecialSituationByIdService,
  GapFinderUpdateSpecialSituationsService,
};

// 6 - export handlers
export {
  GapFinderCreateSpecialSituationHandler,
  GapFinderCreateSpecialSituationsHandler,
  GapFinderDeleteSpecialSituationByIdHandler,
  GapFinderDeleteSpecialSituationsHandler,
  GapFinderFindSpecialSituationByIdHandler,
  GapFinderFindSpecialSituationHandler,
  GapFinderGetSpecialSituationsHandler,
  GapFinderPaginateSpecialSituationsHandler,
  GapFinderUpdateSpecialSituationByIdHandler,
  GapFinderUpdateSpecialSituationsHandler,
};

