/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FixtureDrizzleLargeCatalogItemRepository } from './infrastructure/drizzle/fixture-drizzle-large-catalog-item.repository.js';
export { fixtureLargeCatalogItemTable } from './infrastructure/drizzle/fixture-drizzle-large-catalog-item.schema.js';

// 3 - import services
import { FixtureCountLargeCatalogItemService } from './application/count/fixture-count-large-catalog-item.service.js';
import { FixtureCreateLargeCatalogItemService } from './application/create/fixture-create-large-catalog-item.service.js';
import { FixtureCreateLargeCatalogItemsService } from './application/create/fixture-create-large-catalog-items.service.js';
import { FixtureDeleteLargeCatalogItemByIdService } from './application/delete/fixture-delete-large-catalog-item-by-id.service.js';
import { FixtureDeleteLargeCatalogItemsService } from './application/delete/fixture-delete-large-catalog-items.service.js';
import { FixtureFindLargeCatalogItemByIdService } from './application/find/fixture-find-large-catalog-item-by-id.service.js';
import { FixtureFindLargeCatalogItemService } from './application/find/fixture-find-large-catalog-item.service.js';
import { FixtureGetLargeCatalogItemsService } from './application/get/fixture-get-large-catalog-items.service.js';
import { FixtureMaxLargeCatalogItemService } from './application/max/fixture-max-large-catalog-item.service.js';
import { FixtureMinLargeCatalogItemService } from './application/min/fixture-min-large-catalog-item.service.js';
import { FixturePaginateLargeCatalogItemsService } from './application/paginate/fixture-paginate-large-catalog-items.service.js';
import { FixtureSumLargeCatalogItemService } from './application/sum/fixture-sum-large-catalog-item.service.js';
import { FixtureUpdateAndIncrementLargeCatalogItemsService } from './application/update/fixture-update-and-increment-large-catalog-items.service.js';
import { FixtureUpdateLargeCatalogItemByIdService } from './application/update/fixture-update-large-catalog-item-by-id.service.js';
import { FixtureUpdateLargeCatalogItemsService } from './application/update/fixture-update-large-catalog-items.service.js';

// 4 - import handlers
import { FixtureCountLargeCatalogItemHandler } from './application/count/fixture-count-large-catalog-item.handler.js';
import { FixtureCreateLargeCatalogItemHandler } from './application/create/fixture-create-large-catalog-item.handler.js';
import { FixtureCreateLargeCatalogItemsHandler } from './application/create/fixture-create-large-catalog-items.handler.js';
import { FixtureDeleteLargeCatalogItemByIdHandler } from './application/delete/fixture-delete-large-catalog-item-by-id.handler.js';
import { FixtureDeleteLargeCatalogItemsHandler } from './application/delete/fixture-delete-large-catalog-items.handler.js';
import { FixtureFindLargeCatalogItemByIdHandler } from './application/find/fixture-find-large-catalog-item-by-id.handler.js';
import { FixtureFindLargeCatalogItemHandler } from './application/find/fixture-find-large-catalog-item.handler.js';
import { FixtureGetLargeCatalogItemsHandler } from './application/get/fixture-get-large-catalog-items.handler.js';
import { FixtureMaxLargeCatalogItemHandler } from './application/max/fixture-max-large-catalog-item.handler.js';
import { FixtureMinLargeCatalogItemHandler } from './application/min/fixture-min-large-catalog-item.handler.js';
import { FixturePaginateLargeCatalogItemsHandler } from './application/paginate/fixture-paginate-large-catalog-items.handler.js';
import { FixtureSumLargeCatalogItemHandler } from './application/sum/fixture-sum-large-catalog-item.handler.js';
import { FixtureUpdateLargeCatalogItemByIdHandler } from './application/update/fixture-update-large-catalog-item-by-id.handler.js';
import { FixtureUpdateLargeCatalogItemsHandler } from './application/update/fixture-update-large-catalog-items.handler.js';

// 5 - export services
export {
  FixtureCountLargeCatalogItemService,
  FixtureCreateLargeCatalogItemService,
  FixtureCreateLargeCatalogItemsService,
  FixtureDeleteLargeCatalogItemByIdService,
  FixtureDeleteLargeCatalogItemsService,
  FixtureFindLargeCatalogItemByIdService,
  FixtureFindLargeCatalogItemService,
  FixtureGetLargeCatalogItemsService,
  FixtureMaxLargeCatalogItemService,
  FixtureMinLargeCatalogItemService,
  FixturePaginateLargeCatalogItemsService,
  FixtureSumLargeCatalogItemService,
  FixtureUpdateAndIncrementLargeCatalogItemsService,
  FixtureUpdateLargeCatalogItemByIdService,
  FixtureUpdateLargeCatalogItemsService,
};

// 6 - export handlers
export {
  FixtureCountLargeCatalogItemHandler,
  FixtureCreateLargeCatalogItemHandler,
  FixtureCreateLargeCatalogItemsHandler,
  FixtureDeleteLargeCatalogItemByIdHandler,
  FixtureDeleteLargeCatalogItemsHandler,
  FixtureFindLargeCatalogItemByIdHandler,
  FixtureFindLargeCatalogItemHandler,
  FixtureGetLargeCatalogItemsHandler,
  FixtureMaxLargeCatalogItemHandler,
  FixtureMinLargeCatalogItemHandler,
  FixturePaginateLargeCatalogItemsHandler,
  FixtureSumLargeCatalogItemHandler,
  FixtureUpdateLargeCatalogItemByIdHandler,
  FixtureUpdateLargeCatalogItemsHandler,
};

export const FixtureLargeCatalogItemHandlers = [
  FixtureCreateLargeCatalogItemHandler,
  FixtureCreateLargeCatalogItemsHandler,
  FixturePaginateLargeCatalogItemsHandler,
  FixtureGetLargeCatalogItemsHandler,
  FixtureFindLargeCatalogItemByIdHandler,
  FixtureFindLargeCatalogItemHandler,
  FixtureCountLargeCatalogItemHandler,
  FixtureMaxLargeCatalogItemHandler,
  FixtureMinLargeCatalogItemHandler,
  FixtureSumLargeCatalogItemHandler,
  FixtureUpdateLargeCatalogItemByIdHandler,
  FixtureUpdateLargeCatalogItemsHandler,
  FixtureDeleteLargeCatalogItemByIdHandler,
  FixtureDeleteLargeCatalogItemsHandler,
];

export const FixtureLargeCatalogItemServices = [
  FixtureCreateLargeCatalogItemService,
  FixtureCreateLargeCatalogItemsService,
  FixturePaginateLargeCatalogItemsService,
  FixtureGetLargeCatalogItemsService,
  FixtureFindLargeCatalogItemService,
  FixtureFindLargeCatalogItemByIdService,
  FixtureCountLargeCatalogItemService,
  FixtureMaxLargeCatalogItemService,
  FixtureMinLargeCatalogItemService,
  FixtureSumLargeCatalogItemService,
  FixtureUpdateLargeCatalogItemByIdService,
  FixtureUpdateLargeCatalogItemsService,
  FixtureUpdateAndIncrementLargeCatalogItemsService,
  FixtureDeleteLargeCatalogItemByIdService,
  FixtureDeleteLargeCatalogItemsService,
];
