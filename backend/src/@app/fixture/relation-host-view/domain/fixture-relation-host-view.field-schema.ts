/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureRelationHostView, derived from blueprint/fixture/relation-host-view.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureRelationHostViewFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'rowId',
    type: 'bigint',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'selectItemId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'selectItem',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureSmallCatalogItemFieldSchema,
  },
  {
    name: 'searchItemId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'searchItem',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureLargeCatalogItemFieldSchema,
  },
  {
    name: 'asyncItemId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'asyncItem',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureLargeCatalogItemFieldSchema,
  },
  {
    name: 'gridItemId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'gridItem',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureLargeCatalogItemFieldSchema,
  },
  {
    name: 'multipleSelectItems',
    type: 'relation',
    cardinality: 'many',
    target: () => FixtureSmallCatalogItemFieldSchema,
  },
  {
    name: 'multipleSearchItems',
    type: 'relation',
    cardinality: 'many',
    target: () => FixtureLargeCatalogItemFieldSchema,
  },
  {
    name: 'asyncMultipleItems',
    type: 'relation',
    cardinality: 'many',
    target: () => FixtureLargeCatalogItemFieldSchema,
  },
  {
    name: 'gridMultipleItems',
    type: 'relation',
    cardinality: 'many',
    target: () => FixtureLargeCatalogItemFieldSchema,
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'deletedAt',
    type: 'dateTime',
    nullable: true,
  },
];
