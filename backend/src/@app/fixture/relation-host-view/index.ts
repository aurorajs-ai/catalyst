/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FixtureDrizzleRelationHostViewRepository } from './infrastructure/drizzle/fixture-drizzle-relation-host-view.repository.js';
export { fixtureRelationHostViewTable } from './infrastructure/drizzle/fixture-drizzle-relation-host-view.schema.js';

// 3 - import services
import { FixtureCountRelationHostViewService } from './application/count/fixture-count-relation-host-view.service.js';
import { FixtureCreateRelationHostViewService } from './application/create/fixture-create-relation-host-view.service.js';
import { FixtureCreateRelationHostViewsService } from './application/create/fixture-create-relation-host-views.service.js';
import { FixtureDeleteRelationHostViewByIdService } from './application/delete/fixture-delete-relation-host-view-by-id.service.js';
import { FixtureDeleteRelationHostViewsService } from './application/delete/fixture-delete-relation-host-views.service.js';
import { FixtureFindRelationHostViewByIdService } from './application/find/fixture-find-relation-host-view-by-id.service.js';
import { FixtureFindRelationHostViewService } from './application/find/fixture-find-relation-host-view.service.js';
import { FixtureGetRelationHostViewsService } from './application/get/fixture-get-relation-host-views.service.js';
import { FixtureMaxRelationHostViewService } from './application/max/fixture-max-relation-host-view.service.js';
import { FixtureMinRelationHostViewService } from './application/min/fixture-min-relation-host-view.service.js';
import { FixturePaginateRelationHostViewsService } from './application/paginate/fixture-paginate-relation-host-views.service.js';
import { FixtureSumRelationHostViewService } from './application/sum/fixture-sum-relation-host-view.service.js';
import { FixtureUpdateAndIncrementRelationHostViewsService } from './application/update/fixture-update-and-increment-relation-host-views.service.js';
import { FixtureUpdateRelationHostViewByIdService } from './application/update/fixture-update-relation-host-view-by-id.service.js';
import { FixtureUpdateRelationHostViewsService } from './application/update/fixture-update-relation-host-views.service.js';

// 4 - import handlers
import { FixtureCountRelationHostViewHandler } from './application/count/fixture-count-relation-host-view.handler.js';
import { FixtureCreateRelationHostViewHandler } from './application/create/fixture-create-relation-host-view.handler.js';
import { FixtureCreateRelationHostViewsHandler } from './application/create/fixture-create-relation-host-views.handler.js';
import { FixtureDeleteRelationHostViewByIdHandler } from './application/delete/fixture-delete-relation-host-view-by-id.handler.js';
import { FixtureDeleteRelationHostViewsHandler } from './application/delete/fixture-delete-relation-host-views.handler.js';
import { FixtureFindRelationHostViewByIdHandler } from './application/find/fixture-find-relation-host-view-by-id.handler.js';
import { FixtureFindRelationHostViewHandler } from './application/find/fixture-find-relation-host-view.handler.js';
import { FixtureGetRelationHostViewsHandler } from './application/get/fixture-get-relation-host-views.handler.js';
import { FixtureMaxRelationHostViewHandler } from './application/max/fixture-max-relation-host-view.handler.js';
import { FixtureMinRelationHostViewHandler } from './application/min/fixture-min-relation-host-view.handler.js';
import { FixturePaginateRelationHostViewsHandler } from './application/paginate/fixture-paginate-relation-host-views.handler.js';
import { FixtureSumRelationHostViewHandler } from './application/sum/fixture-sum-relation-host-view.handler.js';
import { FixtureUpdateRelationHostViewByIdHandler } from './application/update/fixture-update-relation-host-view-by-id.handler.js';
import { FixtureUpdateRelationHostViewsHandler } from './application/update/fixture-update-relation-host-views.handler.js';

// 5 - export services
export {
  FixtureCountRelationHostViewService,
  FixtureCreateRelationHostViewService,
  FixtureCreateRelationHostViewsService,
  FixtureDeleteRelationHostViewByIdService,
  FixtureDeleteRelationHostViewsService,
  FixtureFindRelationHostViewByIdService,
  FixtureFindRelationHostViewService,
  FixtureGetRelationHostViewsService,
  FixtureMaxRelationHostViewService,
  FixtureMinRelationHostViewService,
  FixturePaginateRelationHostViewsService,
  FixtureSumRelationHostViewService,
  FixtureUpdateAndIncrementRelationHostViewsService,
  FixtureUpdateRelationHostViewByIdService,
  FixtureUpdateRelationHostViewsService,
};

// 6 - export handlers
export {
  FixtureCountRelationHostViewHandler,
  FixtureCreateRelationHostViewHandler,
  FixtureCreateRelationHostViewsHandler,
  FixtureDeleteRelationHostViewByIdHandler,
  FixtureDeleteRelationHostViewsHandler,
  FixtureFindRelationHostViewByIdHandler,
  FixtureFindRelationHostViewHandler,
  FixtureGetRelationHostViewsHandler,
  FixtureMaxRelationHostViewHandler,
  FixtureMinRelationHostViewHandler,
  FixturePaginateRelationHostViewsHandler,
  FixtureSumRelationHostViewHandler,
  FixtureUpdateRelationHostViewByIdHandler,
  FixtureUpdateRelationHostViewsHandler,
};

export const FixtureRelationHostViewHandlers = [
  FixtureCreateRelationHostViewHandler,
  FixtureCreateRelationHostViewsHandler,
  FixturePaginateRelationHostViewsHandler,
  FixtureGetRelationHostViewsHandler,
  FixtureFindRelationHostViewByIdHandler,
  FixtureFindRelationHostViewHandler,
  FixtureCountRelationHostViewHandler,
  FixtureMaxRelationHostViewHandler,
  FixtureMinRelationHostViewHandler,
  FixtureSumRelationHostViewHandler,
  FixtureUpdateRelationHostViewByIdHandler,
  FixtureUpdateRelationHostViewsHandler,
  FixtureDeleteRelationHostViewByIdHandler,
  FixtureDeleteRelationHostViewsHandler,
];

export const FixtureRelationHostViewServices = [
  FixtureCreateRelationHostViewService,
  FixtureCreateRelationHostViewsService,
  FixturePaginateRelationHostViewsService,
  FixtureGetRelationHostViewsService,
  FixtureFindRelationHostViewService,
  FixtureFindRelationHostViewByIdService,
  FixtureCountRelationHostViewService,
  FixtureMaxRelationHostViewService,
  FixtureMinRelationHostViewService,
  FixtureSumRelationHostViewService,
  FixtureUpdateRelationHostViewByIdService,
  FixtureUpdateRelationHostViewsService,
  FixtureUpdateAndIncrementRelationHostViewsService,
  FixtureDeleteRelationHostViewByIdService,
  FixtureDeleteRelationHostViewsService,
];
