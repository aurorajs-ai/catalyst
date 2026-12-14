/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-async-multiple-item.module.yaml
 */
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureRelationHostViewAsyncMultipleItem, derived from blueprint/fixture/relation-host-view-async-multiple-item.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureRelationHostViewAsyncMultipleItemFieldSchema: FieldSchema[] = [
  {
    name: 'relationHostViewId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'relationHostView',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureRelationHostViewFieldSchema,
  },
  {
    name: 'asyncMultipleItemId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'asyncMultipleItem',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureLargeCatalogItemFieldSchema,
  },
];
