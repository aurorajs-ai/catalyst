/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzlePeerGroupRepository } from './infrastructure/drizzle/gap-finder-drizzle-peer-group.repository';
export { gapFinderPeerGroupTable } from './infrastructure/drizzle/gap-finder-drizzle-peer-group.schema';

// 3 - import services
import { GapFinderCreatePeerGroupService } from './application/create/gap-finder-create-peer-group.service';
import { GapFinderCreatePeerGroupsService } from './application/create/gap-finder-create-peer-groups.service';
import { GapFinderDeletePeerGroupByIdService } from './application/delete/gap-finder-delete-peer-group-by-id.service';
import { GapFinderDeletePeerGroupsService } from './application/delete/gap-finder-delete-peer-groups.service';
import { GapFinderFindPeerGroupByIdService } from './application/find/gap-finder-find-peer-group-by-id.service';
import { GapFinderFindPeerGroupService } from './application/find/gap-finder-find-peer-group.service';
import { GapFinderGetPeerGroupsService } from './application/get/gap-finder-get-peer-groups.service';
import { GapFinderPaginatePeerGroupsService } from './application/paginate/gap-finder-paginate-peer-groups.service';
import { GapFinderUpdatePeerGroupByIdService } from './application/update/gap-finder-update-peer-group-by-id.service';
import { GapFinderUpdatePeerGroupsService } from './application/update/gap-finder-update-peer-groups.service';

// 4 - import handlers
import { GapFinderCreatePeerGroupHandler } from './application/create/gap-finder-create-peer-group.handler';
import { GapFinderCreatePeerGroupsHandler } from './application/create/gap-finder-create-peer-groups.handler';
import { GapFinderDeletePeerGroupByIdHandler } from './application/delete/gap-finder-delete-peer-group-by-id.handler';
import { GapFinderDeletePeerGroupsHandler } from './application/delete/gap-finder-delete-peer-groups.handler';
import { GapFinderFindPeerGroupByIdHandler } from './application/find/gap-finder-find-peer-group-by-id.handler';
import { GapFinderFindPeerGroupHandler } from './application/find/gap-finder-find-peer-group.handler';
import { GapFinderGetPeerGroupsHandler } from './application/get/gap-finder-get-peer-groups.handler';
import { GapFinderPaginatePeerGroupsHandler } from './application/paginate/gap-finder-paginate-peer-groups.handler';
import { GapFinderUpdatePeerGroupByIdHandler } from './application/update/gap-finder-update-peer-group-by-id.handler';
import { GapFinderUpdatePeerGroupsHandler } from './application/update/gap-finder-update-peer-groups.handler';

export const GapFinderPeerGroupHandlers = [
  GapFinderCreatePeerGroupHandler,
  GapFinderCreatePeerGroupsHandler,
  GapFinderPaginatePeerGroupsHandler,
  GapFinderGetPeerGroupsHandler,
  GapFinderFindPeerGroupByIdHandler,
  GapFinderFindPeerGroupHandler,
  GapFinderUpdatePeerGroupByIdHandler,
  GapFinderUpdatePeerGroupsHandler,
  GapFinderDeletePeerGroupByIdHandler,
  GapFinderDeletePeerGroupsHandler,
];

export const GapFinderPeerGroupServices = [
  GapFinderCreatePeerGroupService,
  GapFinderCreatePeerGroupsService,
  GapFinderPaginatePeerGroupsService,
  GapFinderGetPeerGroupsService,
  GapFinderFindPeerGroupService,
  GapFinderFindPeerGroupByIdService,
  GapFinderUpdatePeerGroupByIdService,
  GapFinderUpdatePeerGroupsService,
  GapFinderDeletePeerGroupByIdService,
  GapFinderDeletePeerGroupsService,
];
// 5 - export services
export {
  GapFinderCreatePeerGroupService,
  GapFinderCreatePeerGroupsService,
  GapFinderDeletePeerGroupByIdService,
  GapFinderDeletePeerGroupsService,
  GapFinderFindPeerGroupByIdService,
  GapFinderFindPeerGroupService,
  GapFinderGetPeerGroupsService,
  GapFinderPaginatePeerGroupsService,
  GapFinderUpdatePeerGroupByIdService,
  GapFinderUpdatePeerGroupsService,
};

// 6 - export handlers
export {
  GapFinderCreatePeerGroupHandler,
  GapFinderCreatePeerGroupsHandler,
  GapFinderDeletePeerGroupByIdHandler,
  GapFinderDeletePeerGroupsHandler,
  GapFinderFindPeerGroupByIdHandler,
  GapFinderFindPeerGroupHandler,
  GapFinderGetPeerGroupsHandler,
  GapFinderPaginatePeerGroupsHandler,
  GapFinderUpdatePeerGroupByIdHandler,
  GapFinderUpdatePeerGroupsHandler,
};

