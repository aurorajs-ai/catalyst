/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
// 1 - export DTOs
export { FixtureRelationHostViewGridMultipleItemDto } from './dto/fixture-relation-host-view-grid-multiple-item.dto.js';
export { FixtureUpdateRelationHostViewGridMultipleItemByIdDto } from './dto/fixture-update-relation-host-view-grid-multiple-item-by-id.dto.js';
export { FixtureUpdateRelationHostViewGridMultipleItemsDto } from './dto/fixture-update-relation-host-view-grid-multiple-items.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  FixtureCreateRelationHostViewGridMultipleItemsResolver,
  FixtureDeleteRelationHostViewGridMultipleItemsResolver,
  FixtureGetRelationHostViewGridMultipleItemsResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { FixtureCreateRelationHostViewGridMultipleItemsResolver } from './resolvers/fixture-create-relation-host-view-grid-multiple-items.resolver.js';
import { FixtureDeleteRelationHostViewGridMultipleItemsResolver } from './resolvers/fixture-delete-relation-host-view-grid-multiple-items.resolver.js';
import { FixtureGetRelationHostViewGridMultipleItemsResolver } from './resolvers/fixture-get-relation-host-view-grid-multiple-items.resolver.js';

export const FixtureRelationHostViewGridMultipleItemApiControllers = [];

export const FixtureRelationHostViewGridMultipleItemApiResolvers = [
  FixtureCreateRelationHostViewGridMultipleItemsResolver,
  FixtureGetRelationHostViewGridMultipleItemsResolver,
  FixtureDeleteRelationHostViewGridMultipleItemsResolver,
];
