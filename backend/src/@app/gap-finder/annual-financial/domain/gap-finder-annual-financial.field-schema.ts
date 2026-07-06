/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderAnnualFinancial, derived from cliter/gap-finder/annual-financial.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderAnnualFinancialFieldSchema: FieldSchema[] = [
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
    name: 'fiscalYear',
    type: 'int',
    nullable: false,
  },
  {
    name: 'revenue',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'ebitda',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'ebit',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'netIncome',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'fcf',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'totalDebt',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'netDebt',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'cash',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'equity',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'sharesOutstanding',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'grossMargin',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'ebitdaMargin',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'netMargin',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'roic',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'roe',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'filingDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'fiscalPeriodEnd',
    type: 'date',
    nullable: true,
  },
  {
    name: 'reportedCurrency',
    type: 'varchar',
    nullable: true,
    maxLength: 8,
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
