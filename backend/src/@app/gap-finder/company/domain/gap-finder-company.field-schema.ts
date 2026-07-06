/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderCompany, derived from cliter/gap-finder/company.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderCompanyFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'ticker',
    type: 'varchar',
    nullable: false,
    maxLength: 16,
    rules: { minLength: 1 },
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'sector',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'industry',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'country',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'cik',
    type: 'varchar',
    nullable: true,
    maxLength: 16,
  },
  {
    name: 'isin',
    type: 'varchar',
    nullable: true,
    maxLength: 16,
  },
  {
    name: 'fiscalYearEnd',
    type: 'varchar',
    nullable: true,
    maxLength: 8,
  },
  {
    name: 'reportingCurrency',
    type: 'varchar',
    nullable: true,
    maxLength: 8,
  },
  {
    name: 'tickerHistory',
    type: 'relation',
    cardinality: 'many',
    target: () => GapFinderTickerHistoryFieldSchema,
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
