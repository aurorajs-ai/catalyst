/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for CommonCountry, derived from blueprint/common/country.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const CommonCountryFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'iso3166Alpha2',
    type: 'char',
    nullable: false,
    maxLength: 2,
    rules: { minLength: 1 },
  },
  {
    name: 'iso3166Alpha3',
    type: 'char',
    nullable: false,
    maxLength: 3,
    rules: { minLength: 1 },
  },
  {
    name: 'iso3166Numeric',
    type: 'char',
    nullable: false,
    maxLength: 3,
    rules: { minLength: 1 },
  },
  {
    name: 'externalId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'prefix',
    type: 'varchar',
    nullable: true,
    maxLength: 5,
  },
  {
    name: 'image',
    type: 'varchar',
    nullable: true,
    maxLength: 1022,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'administrativeAreas',
    type: 'json',
    nullable: true,
  },
  {
    name: 'latitude',
    type: 'decimal',
    nullable: true,
    decimals: [9, 7],
  },
  {
    name: 'longitude',
    type: 'decimal',
    nullable: true,
    decimals: [10, 7],
  },
  {
    name: 'zoom',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'mapType',
    type: 'enum',
    nullable: true,
    enumOptions: ['ROADMAP', 'SATELLITE', 'HYBRID', 'TERRAIN'],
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
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'slug',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'administrativeAreaLevel1',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'administrativeAreaLevel2',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'administrativeAreaLevel3',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'countryI18n',
    type: 'relation',
    cardinality: 'many',
    target: () => CommonCountryI18nFieldSchema,
  },
];

/**
 * FieldSchema for the CommonCountryI18n companion table (i18nStrategy: table).
 * Target of the `countryI18n` relation above: the repository only lets a query
 * traverse relations declared here. The companion's own relation back to the parent is
 * deliberately not declared.
 */
export const CommonCountryI18nFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
  },
  {
    name: 'rowId',
    type: 'bigint',
    nullable: false,
  },
  {
    name: 'countryId',
    type: 'id',
    nullable: false,
  },
  {
    name: 'langId',
    type: 'id',
    nullable: false,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'slug',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'administrativeAreaLevel1',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'administrativeAreaLevel2',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'administrativeAreaLevel3',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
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
