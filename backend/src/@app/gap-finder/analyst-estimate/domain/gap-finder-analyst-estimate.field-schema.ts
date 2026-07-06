/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderAnalystEstimate, derived from cliter/gap-finder/analyst-estimate.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderAnalystEstimateFieldSchema: FieldSchema[] = [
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
    name: 'targetFiscalYear',
    type: 'int',
    nullable: false,
  },
  {
    name: 'estimateDate',
    type: 'date',
    nullable: false,
  },
  {
    name: 'revenueEstimate',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'epsEstimate',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
  },
  {
    name: 'revenueEstimateHigh',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'revenueEstimateLow',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'analystCount',
    type: 'int',
    nullable: true,
  },
  {
    name: 'source',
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
