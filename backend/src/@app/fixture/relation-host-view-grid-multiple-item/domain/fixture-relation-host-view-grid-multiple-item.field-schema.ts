/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureRelationHostViewGridMultipleItem, derived from blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureRelationHostViewGridMultipleItemFieldSchema: FieldSchema[] = [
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
    name: 'gridMultipleItemId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'gridMultipleItem',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureLargeCatalogItemFieldSchema,
  },
];
