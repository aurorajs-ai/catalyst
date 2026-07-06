/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreatePositionEventDto } from './dto/gap-finder-create-position-event.dto';
export { GapFinderPositionEventDto } from './dto/gap-finder-position-event.dto';
export { GapFinderUpdatePositionEventByIdDto } from './dto/gap-finder-update-position-event-by-id.dto';
export { GapFinderUpdatePositionEventsDto } from './dto/gap-finder-update-position-events.dto';

// 2 - export controllers
export {
  GapFinderCreatePositionEventController,
  GapFinderDeletePositionEventByIdController,
  GapFinderDeletePositionEventsController,
  GapFinderFindPositionEventByIdController,
  GapFinderFindPositionEventController,
  GapFinderGetPositionEventsController,
  GapFinderPaginatePositionEventsController,
  GapFinderUpdatePositionEventByIdController,
};

// 3 - export resolvers
export {
  GapFinderCreatePositionEventResolver,
  GapFinderDeletePositionEventByIdResolver,
  GapFinderDeletePositionEventsResolver,
  GapFinderFindPositionEventByIdResolver,
  GapFinderFindPositionEventResolver,
  GapFinderGetPositionEventsResolver,
  GapFinderPaginatePositionEventsResolver,
  GapFinderUpdatePositionEventByIdResolver,
};

// 4 - import controllers
import { GapFinderCreatePositionEventController } from './controllers/gap-finder-create-position-event.controller';
import { GapFinderDeletePositionEventByIdController } from './controllers/gap-finder-delete-position-event-by-id.controller';
import { GapFinderDeletePositionEventsController } from './controllers/gap-finder-delete-position-events.controller';
import { GapFinderFindPositionEventByIdController } from './controllers/gap-finder-find-position-event-by-id.controller';
import { GapFinderFindPositionEventController } from './controllers/gap-finder-find-position-event.controller';
import { GapFinderGetPositionEventsController } from './controllers/gap-finder-get-position-events.controller';
import { GapFinderPaginatePositionEventsController } from './controllers/gap-finder-paginate-position-events.controller';
import { GapFinderUpdatePositionEventByIdController } from './controllers/gap-finder-update-position-event-by-id.controller';

// 5 - import resolvers
import { GapFinderCreatePositionEventResolver } from './resolvers/gap-finder-create-position-event.resolver';
import { GapFinderDeletePositionEventByIdResolver } from './resolvers/gap-finder-delete-position-event-by-id.resolver';
import { GapFinderDeletePositionEventsResolver } from './resolvers/gap-finder-delete-position-events.resolver';
import { GapFinderFindPositionEventByIdResolver } from './resolvers/gap-finder-find-position-event-by-id.resolver';
import { GapFinderFindPositionEventResolver } from './resolvers/gap-finder-find-position-event.resolver';
import { GapFinderGetPositionEventsResolver } from './resolvers/gap-finder-get-position-events.resolver';
import { GapFinderPaginatePositionEventsResolver } from './resolvers/gap-finder-paginate-position-events.resolver';
import { GapFinderUpdatePositionEventByIdResolver } from './resolvers/gap-finder-update-position-event-by-id.resolver';

export const GapFinderPositionEventApiControllers = [
  GapFinderCreatePositionEventController,
  GapFinderPaginatePositionEventsController,
  GapFinderGetPositionEventsController,
  GapFinderFindPositionEventByIdController,
  GapFinderFindPositionEventController,
  GapFinderUpdatePositionEventByIdController,
  GapFinderDeletePositionEventByIdController,
  GapFinderDeletePositionEventsController,
];

export const GapFinderPositionEventApiResolvers = [
  GapFinderCreatePositionEventResolver,
  GapFinderPaginatePositionEventsResolver,
  GapFinderGetPositionEventsResolver,
  GapFinderFindPositionEventByIdResolver,
  GapFinderFindPositionEventResolver,
  GapFinderUpdatePositionEventByIdResolver,
  GapFinderDeletePositionEventByIdResolver,
  GapFinderDeletePositionEventsResolver,
];
