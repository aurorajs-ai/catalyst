/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FiscalTax, derived from blueprint/fiscal/tax.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FiscalTaxFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'externalId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'percentage',
    type: 'decimal',
    nullable: false,
    decimals: [5, 2],
  },
  {
    name: 'taxGroupId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'taxGroup',
    type: 'relation',
    cardinality: 'one',
    target: () => FiscalTaxGroupFieldSchema,
  },
  {
    name: 'category',
    type: 'enum',
    nullable: false,
    enumOptions: [
      'STANDARD_VAT',
      'EXEMPT_VAT',
      'INTRA_COMMUNITY',
      'REVERSE_CHARGE',
      'EQUIVALENCE_SURCHARGE',
      'WITHHOLDING',
      'RENTAL_WITHHOLDING',
      'PASS_THROUGH',
      'EXPORT',
      'EU_CONSUMER_VAT',
      'IMPORT_CUSTOMS',
      'IMPORT_SERVICES',
      'IMPORT_PENDING_CUSTOMS',
      'AGRICULTURE',
    ],
  },
  {
    name: 'scope',
    type: 'enum',
    nullable: false,
    enumOptions: ['PURCHASES', 'SALES'],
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
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'administrativeAreaLevel1',
    type: 'relation',
    cardinality: 'one',
    target: () => CommonAdministrativeAreaLevel1FieldSchema,
  },
  {
    name: 'positions',
    type: 'relation',
    cardinality: 'many',
    target: () => FiscalPositionFieldSchema,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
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
