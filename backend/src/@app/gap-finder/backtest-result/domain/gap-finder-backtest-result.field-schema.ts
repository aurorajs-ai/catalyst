/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run';
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderBacktestResult, derived from cliter/gap-finder/backtest-result.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderBacktestResultFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'backtestRunId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'backtestRun',
    type: 'relation',
    cardinality: 'one',
    target: () => GapFinderBacktestRunFieldSchema,
  },
  {
    name: 'asOf',
    type: 'date',
    nullable: false,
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
    name: 'verdict',
    type: 'enum',
    nullable: false,
    enumOptions: [
      'HIGHLY_OVERVALUED',
      'OVERVALUED',
      'FAIRLY_VALUED',
      'UNDERVALUED',
      'HIGHLY_UNDERVALUED',
    ],
  },
  {
    name: 'compositeScore',
    type: 'decimal',
    nullable: false,
    decimals: [10, 4],
  },
  {
    name: 'fwdReturn6m',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'fwdReturn12m',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'fwdReturn24m',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'sectorReturn12m',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'marketReturn12m',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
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
