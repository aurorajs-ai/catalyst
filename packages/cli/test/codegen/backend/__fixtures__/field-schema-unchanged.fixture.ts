import type { ModuleDefinitionSchema } from '../../../../src/generator/domain/model.js';

/**
 * Schemas whose FieldSchema output must not change when the companion relation was added.
 * The snapshots next to them (`snapshots/field-schema-unchanged-*.txt`) were captured from the
 * template as it was BEFORE the scalar-entry partial extraction, so they pin "byte for byte as
 * before" against the original, not against the current template.
 */

/** Exercises every scalar branch of the entry (enum, decimals, flags, rules) and both relation kinds. */
export const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'CatalogItem',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
    { enumOptions: ['DRAFT', 'ACTIVE'], name: 'status', nullable: false, type: 'enum' },
    { decimals: [10, 2], name: 'price', nullable: true, type: 'decimal' },
    { name: 'notes', nullable: true, type: 'text' },
    { maxLength: 64, name: 'createdBy', nullable: true, readOnly: true, type: 'varchar' },
    { createOnly: true, maxLength: 32, name: 'sku', nullable: false, type: 'varchar' },
    {
      name: 'categoryId',
      nullable: false,
      relationship: {
        aggregateName: 'CatalogCategory',
        avoidConstraint: false,
        field: 'category',
        modulePath: 'catalog/category',
        type: 'many-to-one',
      },
      type: 'id',
    },
    {
      name: 'roles',
      nullable: false,
      relationship: {
        aggregateName: 'IamRole',
        avoidConstraint: false,
        field: 'roles',
        modulePath: 'iam/role',
        singularName: 'role',
        type: 'many-to-many',
      },
      type: 'relationship',
    },
  ],
  boundedContextName: 'catalog',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'item',
  moduleNames: 'items',
};

/** An embedded-i18n aggregate: translated properties collapse into a jsonb column. */
export const EMBEDDED_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'CommonCountry',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 160, name: 'slug', nullable: true, type: 'varchar' },
    { maxLength: 2, name: 'iso2', nullable: false, type: 'char' },
  ],
  boundedContextName: 'common',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'country',
  moduleNames: 'countries',
};
