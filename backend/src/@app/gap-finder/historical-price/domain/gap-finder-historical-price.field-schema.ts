/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderHistoricalPrice, derived from cliter/gap-finder/historical-price.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderHistoricalPriceFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'companyId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'company',
    type: 'relation',
    cardinality: 'one',
    target: () => GapFinderCompanyFieldSchema,
  },
  {
    name: 'priceDate',
    type: 'date',
    nullable: false,
  },
  {
    name: 'close',
    type: 'decimal',
    nullable: false,
    decimals: [12, 4],
  },
  {
    name: 'marketCap',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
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
