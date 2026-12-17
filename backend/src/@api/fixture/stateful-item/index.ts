/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
// 1 - export DTOs
export { FixtureCreateStatefulItemDto } from './dto/fixture-create-stateful-item.dto.js';
export { FixtureResolveStatefulItemDto } from './dto/fixture-resolve-stateful-item.dto.js';
export { FixtureStatefulItemDto } from './dto/fixture-stateful-item.dto.js';
export { FixtureTransitionStatefulItemDto } from './dto/fixture-transition-stateful-item.dto.js';
export { FixtureUpdateStatefulItemByIdDto } from './dto/fixture-update-stateful-item-by-id.dto.js';
export { FixtureUpdateStatefulItemsDto } from './dto/fixture-update-stateful-items.dto.js';

// 2 - export controllers
export {
  FixtureCreateStatefulItemController,
  FixtureDeleteStatefulItemByIdController,
  FixtureFindStatefulItemByIdController,
  FixtureFindStatefulItemController,
  FixtureGetStatefulItemsController,
  FixturePaginateStatefulItemsController,
  FixtureResolveStatefulItemController,
  FixtureTransitionStatefulItemController,
  FixtureUpdateStatefulItemByIdController,
};

// 3 - export resolvers
export {
  FixtureCreateStatefulItemResolver,
  FixtureDeleteStatefulItemByIdResolver,
  FixtureFindStatefulItemByIdResolver,
  FixtureFindStatefulItemResolver,
  FixtureGetStatefulItemsResolver,
  FixturePaginateStatefulItemsResolver,
  FixtureResolveStatefulItemResolver,
  FixtureTransitionStatefulItemResolver,
  FixtureUpdateStatefulItemByIdResolver,
};

// 4 - import controllers
import { FixtureCreateStatefulItemController } from './controllers/fixture-create-stateful-item.controller.js';
import { FixtureDeleteStatefulItemByIdController } from './controllers/fixture-delete-stateful-item-by-id.controller.js';
import { FixtureFindStatefulItemByIdController } from './controllers/fixture-find-stateful-item-by-id.controller.js';
import { FixtureFindStatefulItemController } from './controllers/fixture-find-stateful-item.controller.js';
import { FixtureGetStatefulItemsController } from './controllers/fixture-get-stateful-items.controller.js';
import { FixturePaginateStatefulItemsController } from './controllers/fixture-paginate-stateful-items.controller.js';
import { FixtureResolveStatefulItemController } from './controllers/fixture-resolve-stateful-item.controller.js';
import { FixtureTransitionStatefulItemController } from './controllers/fixture-transition-stateful-item.controller.js';
import { FixtureUpdateStatefulItemByIdController } from './controllers/fixture-update-stateful-item-by-id.controller.js';

// 5 - import resolvers
import { FixtureCreateStatefulItemResolver } from './resolvers/fixture-create-stateful-item.resolver.js';
import { FixtureDeleteStatefulItemByIdResolver } from './resolvers/fixture-delete-stateful-item-by-id.resolver.js';
import { FixtureFindStatefulItemByIdResolver } from './resolvers/fixture-find-stateful-item-by-id.resolver.js';
import { FixtureFindStatefulItemResolver } from './resolvers/fixture-find-stateful-item.resolver.js';
import { FixtureGetStatefulItemsResolver } from './resolvers/fixture-get-stateful-items.resolver.js';
import { FixturePaginateStatefulItemsResolver } from './resolvers/fixture-paginate-stateful-items.resolver.js';
import { FixtureResolveStatefulItemResolver } from './resolvers/fixture-resolve-stateful-item.resolver.js';
import { FixtureTransitionStatefulItemResolver } from './resolvers/fixture-transition-stateful-item.resolver.js';
import { FixtureUpdateStatefulItemByIdResolver } from './resolvers/fixture-update-stateful-item-by-id.resolver.js';

export const FixtureStatefulItemApiControllers = [
  FixtureCreateStatefulItemController,
  FixturePaginateStatefulItemsController,
  FixtureGetStatefulItemsController,
  FixtureFindStatefulItemByIdController,
  FixtureFindStatefulItemController,
  FixtureUpdateStatefulItemByIdController,
  FixtureDeleteStatefulItemByIdController,
  FixtureTransitionStatefulItemController,
  FixtureResolveStatefulItemController,
];

export const FixtureStatefulItemApiResolvers = [
  FixtureCreateStatefulItemResolver,
  FixturePaginateStatefulItemsResolver,
  FixtureGetStatefulItemsResolver,
  FixtureFindStatefulItemByIdResolver,
  FixtureFindStatefulItemResolver,
  FixtureUpdateStatefulItemByIdResolver,
  FixtureDeleteStatefulItemByIdResolver,
  FixtureTransitionStatefulItemResolver,
  FixtureResolveStatefulItemResolver,
];
