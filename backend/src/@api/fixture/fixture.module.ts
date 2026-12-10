/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture
 */
import { boundedContexts, permissions } from '@app/fixture/fixture.seed.js';
import { FixtureHandlers, FixtureRepositories, FixtureServices } from '@app/fixture/index.js';
import {
  FixtureCatalogSeeder,
  FixtureRulesEngineRegistration,
  FixtureStateMachineRegistration,
} from '@app/fixture/shared/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';
import {
  FixtureCustomFieldChildApiControllers,
  FixtureCustomFieldChildApiResolvers,
} from './custom-field-child/index.js';
import {
  FixtureCustomFieldParentApiControllers,
  FixtureCustomFieldParentApiResolvers,
} from './custom-field-parent/index.js';
import {
  FixtureLargeCatalogItemApiControllers,
  FixtureLargeCatalogItemApiResolvers,
} from './large-catalog-item/index.js';
import {
  FixtureRelationHostDialogAsyncMultipleItemApiControllers,
  FixtureRelationHostDialogAsyncMultipleItemApiResolvers,
} from './relation-host-dialog-async-multiple-item/index.js';
import {
  FixtureRelationHostDialogMultipleSearchItemApiControllers,
  FixtureRelationHostDialogMultipleSearchItemApiResolvers,
} from './relation-host-dialog-multiple-search-item/index.js';
import {
  FixtureRelationHostDialogMultipleSelectItemApiControllers,
  FixtureRelationHostDialogMultipleSelectItemApiResolvers,
} from './relation-host-dialog-multiple-select-item/index.js';
import {
  FixtureRelationHostDialogApiControllers,
  FixtureRelationHostDialogApiResolvers,
} from './relation-host-dialog/index.js';
import {
  FixtureRelationHostViewAsyncMultipleItemApiControllers,
  FixtureRelationHostViewAsyncMultipleItemApiResolvers,
} from './relation-host-view-async-multiple-item/index.js';
import {
  FixtureRelationHostViewGridMultipleItemApiControllers,
  FixtureRelationHostViewGridMultipleItemApiResolvers,
} from './relation-host-view-grid-multiple-item/index.js';
import {
  FixtureRelationHostViewMultipleSearchItemApiControllers,
  FixtureRelationHostViewMultipleSearchItemApiResolvers,
} from './relation-host-view-multiple-search-item/index.js';
import {
  FixtureRelationHostViewMultipleSelectItemApiControllers,
  FixtureRelationHostViewMultipleSelectItemApiResolvers,
} from './relation-host-view-multiple-select-item/index.js';
import {
  FixtureRelationHostViewApiControllers,
  FixtureRelationHostViewApiResolvers,
} from './relation-host-view/index.js';
import {
  FixtureSmallCatalogItemApiControllers,
  FixtureSmallCatalogItemApiResolvers,
} from './small-catalog-item/index.js';
import {
  FixtureStatefulItemApiControllers,
  FixtureStatefulItemApiResolvers,
} from './stateful-item/index.js';

@Module({
  imports: [SharedModule],
  controllers: [
    ...FixtureCustomFieldParentApiControllers,
    ...FixtureCustomFieldChildApiControllers,
    ...FixtureStatefulItemApiControllers,
    ...FixtureSmallCatalogItemApiControllers,
    ...FixtureLargeCatalogItemApiControllers,
    ...FixtureRelationHostViewApiControllers,
    ...FixtureRelationHostViewMultipleSelectItemApiControllers,
    ...FixtureRelationHostViewMultipleSearchItemApiControllers,
    ...FixtureRelationHostViewAsyncMultipleItemApiControllers,
    ...FixtureRelationHostViewGridMultipleItemApiControllers,
    ...FixtureRelationHostDialogApiControllers,
    ...FixtureRelationHostDialogMultipleSelectItemApiControllers,
    ...FixtureRelationHostDialogMultipleSearchItemApiControllers,
    ...FixtureRelationHostDialogAsyncMultipleItemApiControllers,
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    FixtureStateMachineRegistration,
    FixtureRulesEngineRegistration,
    FixtureCatalogSeeder,
    ...FixtureHandlers,
    ...FixtureServices,
    ...FixtureRepositories,
    ...FixtureCustomFieldParentApiResolvers,
    ...FixtureCustomFieldChildApiResolvers,
    ...FixtureStatefulItemApiResolvers,
    ...FixtureSmallCatalogItemApiResolvers,
    ...FixtureLargeCatalogItemApiResolvers,
    ...FixtureRelationHostViewApiResolvers,
    ...FixtureRelationHostViewMultipleSelectItemApiResolvers,
    ...FixtureRelationHostViewMultipleSearchItemApiResolvers,
    ...FixtureRelationHostViewAsyncMultipleItemApiResolvers,
    ...FixtureRelationHostViewGridMultipleItemApiResolvers,
    ...FixtureRelationHostDialogApiResolvers,
    ...FixtureRelationHostDialogMultipleSelectItemApiResolvers,
    ...FixtureRelationHostDialogMultipleSearchItemApiResolvers,
    ...FixtureRelationHostDialogAsyncMultipleItemApiResolvers,
  ],
})
export class FixtureModule {}
