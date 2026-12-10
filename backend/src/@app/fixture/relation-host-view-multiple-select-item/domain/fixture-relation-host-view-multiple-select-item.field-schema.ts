/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-select-item.module.yaml
 */
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureRelationHostViewMultipleSelectItem, derived from blueprint/fixture/relation-host-view-multiple-select-item.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureRelationHostViewMultipleSelectItemFieldSchema: FieldSchema[] = [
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
    name: 'multipleSelectItemId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'multipleSelectItem',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureSmallCatalogItemFieldSchema,
  },
];
