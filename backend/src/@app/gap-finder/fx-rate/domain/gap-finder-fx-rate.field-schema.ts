/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderFxRate, derived from cliter/gap-finder/fx-rate.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderFxRateFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'baseCurrency',
    type: 'varchar',
    nullable: false,
    maxLength: 8,
    rules: { minLength: 1 },
  },
  {
    name: 'quoteCurrency',
    type: 'varchar',
    nullable: false,
    maxLength: 8,
    rules: { minLength: 1 },
  },
  {
    name: 'rateDate',
    type: 'date',
    nullable: false,
  },
  {
    name: 'rate',
    type: 'decimal',
    nullable: false,
    decimals: [18, 8],
  },
  {
    name: 'source',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'ingestedAt',
    type: 'dateTime',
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
