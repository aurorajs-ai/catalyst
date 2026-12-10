/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-multiple-select-item.module.yaml
 */
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureRelationHostDialogMultipleSelectItem, derived from blueprint/fixture/relation-host-dialog-multiple-select-item.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureRelationHostDialogMultipleSelectItemFieldSchema: FieldSchema[] = [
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
