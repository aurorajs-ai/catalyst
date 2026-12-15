/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  FixtureCreateStatefulItemPayload,
  FixtureUpdateStatefulItemByIdPayload,
  FixtureUpdateStatefulItemsPayload,
} from './application/fixture-stateful-item.payload-types.js';
export { FixtureDrizzleStatefulItemRepository } from './infrastructure/drizzle/fixture-drizzle-stateful-item.repository.js';
export { fixtureStatefulItemTable } from './infrastructure/drizzle/fixture-drizzle-stateful-item.schema.js';

// 3 - import services
import { FixtureCreateStatefulItemService } from './application/create/fixture-create-stateful-item.service.js';
import { FixtureDeleteStatefulItemByIdService } from './application/delete/fixture-delete-stateful-item-by-id.service.js';
import { FixtureFindStatefulItemByIdService } from './application/find/fixture-find-stateful-item-by-id.service.js';
import { FixtureFindStatefulItemService } from './application/find/fixture-find-stateful-item.service.js';
import { FixtureGetStatefulItemsService } from './application/get/fixture-get-stateful-items.service.js';
import { FixturePaginateStatefulItemsService } from './application/paginate/fixture-paginate-stateful-items.service.js';
import { FixtureUpdateStatefulItemByIdService } from './application/update/fixture-update-stateful-item-by-id.service.js';

// 4 - import handlers
import { FixtureCreateStatefulItemHandler } from './application/create/fixture-create-stateful-item.handler.js';
import { FixtureDeleteStatefulItemByIdHandler } from './application/delete/fixture-delete-stateful-item-by-id.handler.js';
import { FixtureFindStatefulItemByIdHandler } from './application/find/fixture-find-stateful-item-by-id.handler.js';
import { FixtureFindStatefulItemHandler } from './application/find/fixture-find-stateful-item.handler.js';
import { FixtureGetStatefulItemsHandler } from './application/get/fixture-get-stateful-items.handler.js';
import { FixturePaginateStatefulItemsHandler } from './application/paginate/fixture-paginate-stateful-items.handler.js';
import { FixtureResolveStatefulItemHandler } from './application/resolve/fixture-resolve-stateful-item.handler.js';
import { FixtureTransitionStatefulItemHandler } from './application/transition/fixture-transition-stateful-item.handler.js';
import { FixtureUpdateStatefulItemByIdHandler } from './application/update/fixture-update-stateful-item-by-id.handler.js';

// 5 - export services
export {
  FixtureCreateStatefulItemService,
  FixtureDeleteStatefulItemByIdService,
  FixtureFindStatefulItemByIdService,
  FixtureFindStatefulItemService,
  FixtureGetStatefulItemsService,
  FixturePaginateStatefulItemsService,
  FixtureUpdateStatefulItemByIdService,
};

// 6 - export handlers
export {
  FixtureCreateStatefulItemHandler,
  FixtureDeleteStatefulItemByIdHandler,
  FixtureFindStatefulItemByIdHandler,
  FixtureFindStatefulItemHandler,
  FixtureGetStatefulItemsHandler,
  FixturePaginateStatefulItemsHandler,
  FixtureResolveStatefulItemHandler,
  FixtureTransitionStatefulItemHandler,
  FixtureUpdateStatefulItemByIdHandler,
};

export const FixtureStatefulItemHandlers = [
  FixtureCreateStatefulItemHandler,
  FixturePaginateStatefulItemsHandler,
  FixtureGetStatefulItemsHandler,
  FixtureFindStatefulItemByIdHandler,
  FixtureFindStatefulItemHandler,
  FixtureUpdateStatefulItemByIdHandler,
  FixtureDeleteStatefulItemByIdHandler,
  FixtureTransitionStatefulItemHandler,
  FixtureResolveStatefulItemHandler,
];

export const FixtureStatefulItemServices = [
  FixtureCreateStatefulItemService,
  FixturePaginateStatefulItemsService,
  FixtureGetStatefulItemsService,
  FixtureFindStatefulItemService,
  FixtureFindStatefulItemByIdService,
  FixtureUpdateStatefulItemByIdService,
  FixtureDeleteStatefulItemByIdService,
];
