/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FixtureDrizzleRelationHostViewGridMultipleItemRepository } from './infrastructure/drizzle/fixture-drizzle-relation-host-view-grid-multiple-item.repository.js';
export { fixtureRelationHostViewGridMultipleItemTable } from './infrastructure/drizzle/fixture-drizzle-relation-host-view-grid-multiple-item.schema.js';

// 3 - import services
import { FixtureCreateRelationHostViewGridMultipleItemsService } from './application/create/fixture-create-relation-host-view-grid-multiple-items.service.js';
import { FixtureDeleteRelationHostViewGridMultipleItemsService } from './application/delete/fixture-delete-relation-host-view-grid-multiple-items.service.js';
import { FixtureGetRelationHostViewGridMultipleItemsService } from './application/get/fixture-get-relation-host-view-grid-multiple-items.service.js';

// 4 - import handlers
import { FixtureCreateRelationHostViewGridMultipleItemsHandler } from './application/create/fixture-create-relation-host-view-grid-multiple-items.handler.js';
import { FixtureDeleteRelationHostViewGridMultipleItemsHandler } from './application/delete/fixture-delete-relation-host-view-grid-multiple-items.handler.js';
import { FixtureGetRelationHostViewGridMultipleItemsHandler } from './application/get/fixture-get-relation-host-view-grid-multiple-items.handler.js';

// 5 - export services
export {
  FixtureCreateRelationHostViewGridMultipleItemsService,
  FixtureDeleteRelationHostViewGridMultipleItemsService,
  FixtureGetRelationHostViewGridMultipleItemsService,
};

// 6 - export handlers
export {
  FixtureCreateRelationHostViewGridMultipleItemsHandler,
  FixtureDeleteRelationHostViewGridMultipleItemsHandler,
  FixtureGetRelationHostViewGridMultipleItemsHandler,
};

export const FixtureRelationHostViewGridMultipleItemHandlers = [
  FixtureCreateRelationHostViewGridMultipleItemsHandler,
  FixtureGetRelationHostViewGridMultipleItemsHandler,
  FixtureDeleteRelationHostViewGridMultipleItemsHandler,
];

export const FixtureRelationHostViewGridMultipleItemServices = [
  FixtureCreateRelationHostViewGridMultipleItemsService,
  FixtureGetRelationHostViewGridMultipleItemsService,
  FixtureDeleteRelationHostViewGridMultipleItemsService,
];
