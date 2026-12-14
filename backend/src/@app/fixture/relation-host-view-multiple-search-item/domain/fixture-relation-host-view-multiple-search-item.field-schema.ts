/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-search-item.module.yaml
 */
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureRelationHostViewMultipleSearchItem, derived from blueprint/fixture/relation-host-view-multiple-search-item.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureRelationHostViewMultipleSearchItemFieldSchema: FieldSchema[] = [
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
    name: 'multipleSearchItemId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'multipleSearchItem',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureLargeCatalogItemFieldSchema,
  },
];
