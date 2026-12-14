/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-multiple-search-item.module.yaml
 */
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureRelationHostDialogMultipleSearchItem, derived from blueprint/fixture/relation-host-dialog-multiple-search-item.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureRelationHostDialogMultipleSearchItemFieldSchema: FieldSchema[] = [
  {
    name: 'relationHostDialogId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'relationHostDialog',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureRelationHostDialogFieldSchema,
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
