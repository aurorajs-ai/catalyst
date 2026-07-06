/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreatePeerGroupDto } from './dto/gap-finder-create-peer-group.dto';
export { GapFinderPeerGroupDto } from './dto/gap-finder-peer-group.dto';
export { GapFinderUpdatePeerGroupByIdDto } from './dto/gap-finder-update-peer-group-by-id.dto';
export { GapFinderUpdatePeerGroupsDto } from './dto/gap-finder-update-peer-groups.dto';

// 2 - export controllers
export {
  GapFinderCreatePeerGroupController,
  GapFinderCreatePeerGroupsController,
  GapFinderDeletePeerGroupByIdController,
  GapFinderDeletePeerGroupsController,
  GapFinderFindPeerGroupByIdController,
  GapFinderFindPeerGroupController,
  GapFinderGetPeerGroupsController,
  GapFinderPaginatePeerGroupsController,
  GapFinderUpdatePeerGroupByIdController,
  GapFinderUpdatePeerGroupsController,
};

// 3 - export resolvers
export {
  GapFinderCreatePeerGroupResolver,
  GapFinderCreatePeerGroupsResolver,
  GapFinderDeletePeerGroupByIdResolver,
  GapFinderDeletePeerGroupsResolver,
  GapFinderFindPeerGroupByIdResolver,
  GapFinderFindPeerGroupResolver,
  GapFinderGetPeerGroupsResolver,
  GapFinderPaginatePeerGroupsResolver,
  GapFinderUpdatePeerGroupByIdResolver,
  GapFinderUpdatePeerGroupsResolver,
};

// 4 - import controllers
import { GapFinderCreatePeerGroupController } from './controllers/gap-finder-create-peer-group.controller';
import { GapFinderCreatePeerGroupsController } from './controllers/gap-finder-create-peer-groups.controller';
import { GapFinderDeletePeerGroupByIdController } from './controllers/gap-finder-delete-peer-group-by-id.controller';
import { GapFinderDeletePeerGroupsController } from './controllers/gap-finder-delete-peer-groups.controller';
import { GapFinderFindPeerGroupByIdController } from './controllers/gap-finder-find-peer-group-by-id.controller';
import { GapFinderFindPeerGroupController } from './controllers/gap-finder-find-peer-group.controller';
import { GapFinderGetPeerGroupsController } from './controllers/gap-finder-get-peer-groups.controller';
import { GapFinderPaginatePeerGroupsController } from './controllers/gap-finder-paginate-peer-groups.controller';
import { GapFinderUpdatePeerGroupByIdController } from './controllers/gap-finder-update-peer-group-by-id.controller';
import { GapFinderUpdatePeerGroupsController } from './controllers/gap-finder-update-peer-groups.controller';

// 5 - import resolvers
import { GapFinderCreatePeerGroupResolver } from './resolvers/gap-finder-create-peer-group.resolver';
import { GapFinderCreatePeerGroupsResolver } from './resolvers/gap-finder-create-peer-groups.resolver';
import { GapFinderDeletePeerGroupByIdResolver } from './resolvers/gap-finder-delete-peer-group-by-id.resolver';
import { GapFinderDeletePeerGroupsResolver } from './resolvers/gap-finder-delete-peer-groups.resolver';
import { GapFinderFindPeerGroupByIdResolver } from './resolvers/gap-finder-find-peer-group-by-id.resolver';
import { GapFinderFindPeerGroupResolver } from './resolvers/gap-finder-find-peer-group.resolver';
import { GapFinderGetPeerGroupsResolver } from './resolvers/gap-finder-get-peer-groups.resolver';
import { GapFinderPaginatePeerGroupsResolver } from './resolvers/gap-finder-paginate-peer-groups.resolver';
import { GapFinderUpdatePeerGroupByIdResolver } from './resolvers/gap-finder-update-peer-group-by-id.resolver';
import { GapFinderUpdatePeerGroupsResolver } from './resolvers/gap-finder-update-peer-groups.resolver';

export const GapFinderPeerGroupApiControllers = [
  GapFinderCreatePeerGroupController,
  GapFinderCreatePeerGroupsController,
  GapFinderPaginatePeerGroupsController,
  GapFinderGetPeerGroupsController,
  GapFinderFindPeerGroupByIdController,
  GapFinderFindPeerGroupController,
  GapFinderUpdatePeerGroupByIdController,
  GapFinderUpdatePeerGroupsController,
  GapFinderDeletePeerGroupByIdController,
  GapFinderDeletePeerGroupsController,
];

export const GapFinderPeerGroupApiResolvers = [
  GapFinderCreatePeerGroupResolver,
  GapFinderCreatePeerGroupsResolver,
  GapFinderPaginatePeerGroupsResolver,
  GapFinderGetPeerGroupsResolver,
  GapFinderFindPeerGroupByIdResolver,
  GapFinderFindPeerGroupResolver,
  GapFinderUpdatePeerGroupByIdResolver,
  GapFinderUpdatePeerGroupsResolver,
  GapFinderDeletePeerGroupByIdResolver,
  GapFinderDeletePeerGroupsResolver,
];
