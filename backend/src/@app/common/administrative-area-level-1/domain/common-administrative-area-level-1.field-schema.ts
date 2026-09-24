/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-1.aurora.yaml
 */
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for CommonAdministrativeAreaLevel1, derived from cliter/common/administrative-area-level-1.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const CommonAdministrativeAreaLevel1FieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'countryId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'country',
    type: 'relation',
    cardinality: 'one',
    target: () => CommonCountryFieldSchema,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 8,
    rules: { minLength: 1 },
  },
  {
    name: 'externalId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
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
    name: 'latitude',
    type: 'decimal',
    nullable: true,
    decimals: [16, 14],
  },
  {
    name: 'longitude',
    type: 'decimal',
    nullable: true,
    decimals: [17, 14],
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
];
