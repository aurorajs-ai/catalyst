import {
  FixtureCustomFieldChildHandlers,
  FixtureCustomFieldChildServices,
  FixtureDrizzleCustomFieldChildCustomFieldValueRepository,
  FixtureDrizzleCustomFieldChildRepository,
} from './custom-field-child/index.js';
import {
  FixtureCustomFieldParentHandlers,
  FixtureCustomFieldParentServices,
  FixtureDrizzleCustomFieldParentCustomFieldValueRepository,
  FixtureDrizzleCustomFieldParentI18nRepository,
  FixtureDrizzleCustomFieldParentRepository,
} from './custom-field-parent/index.js';
import {
  FixtureDrizzleLargeCatalogItemRepository,
  FixtureLargeCatalogItemHandlers,
  FixtureLargeCatalogItemServices,
} from './large-catalog-item/index.js';
import {
  FixtureDrizzleRelationHostDialogAsyncMultipleItemRepository,
  FixtureRelationHostDialogAsyncMultipleItemHandlers,
  FixtureRelationHostDialogAsyncMultipleItemServices,
} from './relation-host-dialog-async-multiple-item/index.js';
import {
  FixtureDrizzleRelationHostDialogMultipleSearchItemRepository,
  FixtureRelationHostDialogMultipleSearchItemHandlers,
  FixtureRelationHostDialogMultipleSearchItemServices,
} from './relation-host-dialog-multiple-search-item/index.js';
import {
  FixtureDrizzleRelationHostDialogMultipleSelectItemRepository,
  FixtureRelationHostDialogMultipleSelectItemHandlers,
  FixtureRelationHostDialogMultipleSelectItemServices,
} from './relation-host-dialog-multiple-select-item/index.js';
import {
  FixtureDrizzleRelationHostDialogRepository,
  FixtureRelationHostDialogHandlers,
  FixtureRelationHostDialogServices,
} from './relation-host-dialog/index.js';
import {
  FixtureDrizzleRelationHostViewAsyncMultipleItemRepository,
  FixtureRelationHostViewAsyncMultipleItemHandlers,
  FixtureRelationHostViewAsyncMultipleItemServices,
} from './relation-host-view-async-multiple-item/index.js';
import {
  FixtureDrizzleRelationHostViewGridMultipleItemRepository,
  FixtureRelationHostViewGridMultipleItemHandlers,
  FixtureRelationHostViewGridMultipleItemServices,
} from './relation-host-view-grid-multiple-item/index.js';
import {
  FixtureDrizzleRelationHostViewMultipleSearchItemRepository,
  FixtureRelationHostViewMultipleSearchItemHandlers,
  FixtureRelationHostViewMultipleSearchItemServices,
} from './relation-host-view-multiple-search-item/index.js';
import {
  FixtureDrizzleRelationHostViewMultipleSelectItemRepository,
  FixtureRelationHostViewMultipleSelectItemHandlers,
  FixtureRelationHostViewMultipleSelectItemServices,
} from './relation-host-view-multiple-select-item/index.js';
import {
  FixtureDrizzleRelationHostViewRepository,
  FixtureRelationHostViewHandlers,
  FixtureRelationHostViewServices,
} from './relation-host-view/index.js';
import {
  FixtureDrizzleSmallCatalogItemRepository,
  FixtureSmallCatalogItemHandlers,
  FixtureSmallCatalogItemServices,
} from './small-catalog-item/index.js';
import {
  FixtureDrizzleStatefulItemRepository,
  FixtureStatefulItemHandlers,
  FixtureStatefulItemServices,
} from './stateful-item/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture
 */
export const FixtureHandlers = [
  ...FixtureCustomFieldParentHandlers,
  ...FixtureCustomFieldChildHandlers,
  ...FixtureStatefulItemHandlers,
  ...FixtureSmallCatalogItemHandlers,
  ...FixtureLargeCatalogItemHandlers,
  ...FixtureRelationHostViewHandlers,
  ...FixtureRelationHostViewMultipleSelectItemHandlers,
  ...FixtureRelationHostViewMultipleSearchItemHandlers,
  ...FixtureRelationHostViewAsyncMultipleItemHandlers,
  ...FixtureRelationHostViewGridMultipleItemHandlers,
  ...FixtureRelationHostDialogHandlers,
  ...FixtureRelationHostDialogMultipleSelectItemHandlers,
  ...FixtureRelationHostDialogMultipleSearchItemHandlers,
  ...FixtureRelationHostDialogAsyncMultipleItemHandlers,
];
export const FixtureServices = [
  ...FixtureCustomFieldParentServices,
  ...FixtureCustomFieldChildServices,
  ...FixtureStatefulItemServices,
  ...FixtureSmallCatalogItemServices,
  ...FixtureLargeCatalogItemServices,
  ...FixtureRelationHostViewServices,
  ...FixtureRelationHostViewMultipleSelectItemServices,
  ...FixtureRelationHostViewMultipleSearchItemServices,
  ...FixtureRelationHostViewAsyncMultipleItemServices,
  ...FixtureRelationHostViewGridMultipleItemServices,
  ...FixtureRelationHostDialogServices,
  ...FixtureRelationHostDialogMultipleSelectItemServices,
  ...FixtureRelationHostDialogMultipleSearchItemServices,
  ...FixtureRelationHostDialogAsyncMultipleItemServices,
];
export const FixtureRepositories = [
  FixtureDrizzleCustomFieldParentRepository,
  FixtureDrizzleCustomFieldParentI18nRepository,
  FixtureDrizzleCustomFieldChildRepository,
  FixtureDrizzleCustomFieldParentCustomFieldValueRepository,
  FixtureDrizzleCustomFieldChildCustomFieldValueRepository,
  FixtureDrizzleStatefulItemRepository,
  FixtureDrizzleSmallCatalogItemRepository,
  FixtureDrizzleLargeCatalogItemRepository,
  FixtureDrizzleRelationHostViewRepository,
  FixtureDrizzleRelationHostViewMultipleSelectItemRepository,
  FixtureDrizzleRelationHostViewMultipleSearchItemRepository,
  FixtureDrizzleRelationHostViewAsyncMultipleItemRepository,
  FixtureDrizzleRelationHostViewGridMultipleItemRepository,
  FixtureDrizzleRelationHostDialogRepository,
  FixtureDrizzleRelationHostDialogMultipleSelectItemRepository,
  FixtureDrizzleRelationHostDialogMultipleSearchItemRepository,
  FixtureDrizzleRelationHostDialogAsyncMultipleItemRepository,
];
