/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for CommonAdministrativeAreaLevel2, derived from blueprint/common/administrative-area-level-2.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const CommonAdministrativeAreaLevel2FieldSchema: FieldSchema[] = [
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
    name: 'administrativeAreaLevel1Id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'administrativeAreaLevel1',
    type: 'relation',
    cardinality: 'one',
    target: () => CommonAdministrativeAreaLevel1FieldSchema,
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
];
