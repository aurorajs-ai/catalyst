/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FixtureDrizzleSmallCatalogItemRepository } from './infrastructure/drizzle/fixture-drizzle-small-catalog-item.repository.js';
export { fixtureSmallCatalogItemTable } from './infrastructure/drizzle/fixture-drizzle-small-catalog-item.schema.js';

// 3 - import services
import { FixtureCountSmallCatalogItemService } from './application/count/fixture-count-small-catalog-item.service.js';
import { FixtureCreateSmallCatalogItemService } from './application/create/fixture-create-small-catalog-item.service.js';
import { FixtureCreateSmallCatalogItemsService } from './application/create/fixture-create-small-catalog-items.service.js';
import { FixtureDeleteSmallCatalogItemByIdService } from './application/delete/fixture-delete-small-catalog-item-by-id.service.js';
import { FixtureDeleteSmallCatalogItemsService } from './application/delete/fixture-delete-small-catalog-items.service.js';
import { FixtureFindSmallCatalogItemByIdService } from './application/find/fixture-find-small-catalog-item-by-id.service.js';
import { FixtureFindSmallCatalogItemService } from './application/find/fixture-find-small-catalog-item.service.js';
import { FixtureGetSmallCatalogItemsService } from './application/get/fixture-get-small-catalog-items.service.js';
import { FixtureMaxSmallCatalogItemService } from './application/max/fixture-max-small-catalog-item.service.js';
import { FixtureMinSmallCatalogItemService } from './application/min/fixture-min-small-catalog-item.service.js';
import { FixturePaginateSmallCatalogItemsService } from './application/paginate/fixture-paginate-small-catalog-items.service.js';
import { FixtureSumSmallCatalogItemService } from './application/sum/fixture-sum-small-catalog-item.service.js';
import { FixtureUpdateAndIncrementSmallCatalogItemsService } from './application/update/fixture-update-and-increment-small-catalog-items.service.js';
import { FixtureUpdateSmallCatalogItemByIdService } from './application/update/fixture-update-small-catalog-item-by-id.service.js';
import { FixtureUpdateSmallCatalogItemsService } from './application/update/fixture-update-small-catalog-items.service.js';

// 4 - import handlers
import { FixtureCountSmallCatalogItemHandler } from './application/count/fixture-count-small-catalog-item.handler.js';
import { FixtureCreateSmallCatalogItemHandler } from './application/create/fixture-create-small-catalog-item.handler.js';
import { FixtureCreateSmallCatalogItemsHandler } from './application/create/fixture-create-small-catalog-items.handler.js';
import { FixtureDeleteSmallCatalogItemByIdHandler } from './application/delete/fixture-delete-small-catalog-item-by-id.handler.js';
import { FixtureDeleteSmallCatalogItemsHandler } from './application/delete/fixture-delete-small-catalog-items.handler.js';
import { FixtureFindSmallCatalogItemByIdHandler } from './application/find/fixture-find-small-catalog-item-by-id.handler.js';
import { FixtureFindSmallCatalogItemHandler } from './application/find/fixture-find-small-catalog-item.handler.js';
import { FixtureGetSmallCatalogItemsHandler } from './application/get/fixture-get-small-catalog-items.handler.js';
import { FixtureMaxSmallCatalogItemHandler } from './application/max/fixture-max-small-catalog-item.handler.js';
import { FixtureMinSmallCatalogItemHandler } from './application/min/fixture-min-small-catalog-item.handler.js';
import { FixturePaginateSmallCatalogItemsHandler } from './application/paginate/fixture-paginate-small-catalog-items.handler.js';
import { FixtureSumSmallCatalogItemHandler } from './application/sum/fixture-sum-small-catalog-item.handler.js';
import { FixtureUpdateSmallCatalogItemByIdHandler } from './application/update/fixture-update-small-catalog-item-by-id.handler.js';
import { FixtureUpdateSmallCatalogItemsHandler } from './application/update/fixture-update-small-catalog-items.handler.js';

// 5 - export services
export {
  FixtureCountSmallCatalogItemService,
  FixtureCreateSmallCatalogItemService,
  FixtureCreateSmallCatalogItemsService,
  FixtureDeleteSmallCatalogItemByIdService,
  FixtureDeleteSmallCatalogItemsService,
  FixtureFindSmallCatalogItemByIdService,
  FixtureFindSmallCatalogItemService,
  FixtureGetSmallCatalogItemsService,
  FixtureMaxSmallCatalogItemService,
  FixtureMinSmallCatalogItemService,
  FixturePaginateSmallCatalogItemsService,
  FixtureSumSmallCatalogItemService,
  FixtureUpdateAndIncrementSmallCatalogItemsService,
  FixtureUpdateSmallCatalogItemByIdService,
  FixtureUpdateSmallCatalogItemsService,
};

// 6 - export handlers
export {
  FixtureCountSmallCatalogItemHandler,
  FixtureCreateSmallCatalogItemHandler,
  FixtureCreateSmallCatalogItemsHandler,
  FixtureDeleteSmallCatalogItemByIdHandler,
  FixtureDeleteSmallCatalogItemsHandler,
  FixtureFindSmallCatalogItemByIdHandler,
  FixtureFindSmallCatalogItemHandler,
  FixtureGetSmallCatalogItemsHandler,
  FixtureMaxSmallCatalogItemHandler,
  FixtureMinSmallCatalogItemHandler,
  FixturePaginateSmallCatalogItemsHandler,
  FixtureSumSmallCatalogItemHandler,
  FixtureUpdateSmallCatalogItemByIdHandler,
  FixtureUpdateSmallCatalogItemsHandler,
};

export const FixtureSmallCatalogItemHandlers = [
  FixtureCreateSmallCatalogItemHandler,
  FixtureCreateSmallCatalogItemsHandler,
  FixturePaginateSmallCatalogItemsHandler,
  FixtureGetSmallCatalogItemsHandler,
  FixtureFindSmallCatalogItemByIdHandler,
  FixtureFindSmallCatalogItemHandler,
  FixtureCountSmallCatalogItemHandler,
  FixtureMaxSmallCatalogItemHandler,
  FixtureMinSmallCatalogItemHandler,
  FixtureSumSmallCatalogItemHandler,
  FixtureUpdateSmallCatalogItemByIdHandler,
  FixtureUpdateSmallCatalogItemsHandler,
  FixtureDeleteSmallCatalogItemByIdHandler,
  FixtureDeleteSmallCatalogItemsHandler,
];

export const FixtureSmallCatalogItemServices = [
  FixtureCreateSmallCatalogItemService,
  FixtureCreateSmallCatalogItemsService,
  FixturePaginateSmallCatalogItemsService,
  FixtureGetSmallCatalogItemsService,
  FixtureFindSmallCatalogItemService,
  FixtureFindSmallCatalogItemByIdService,
  FixtureCountSmallCatalogItemService,
  FixtureMaxSmallCatalogItemService,
  FixtureMinSmallCatalogItemService,
  FixtureSumSmallCatalogItemService,
  FixtureUpdateSmallCatalogItemByIdService,
  FixtureUpdateSmallCatalogItemsService,
  FixtureUpdateAndIncrementSmallCatalogItemsService,
  FixtureDeleteSmallCatalogItemByIdService,
  FixtureDeleteSmallCatalogItemsService,
];
