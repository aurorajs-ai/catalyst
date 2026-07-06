/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestResultFieldSchema } from '@app/gap-finder/backtest-result';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderBacktestRun, derived from cliter/gap-finder/backtest-run.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderBacktestRunFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'engineVersion',
    type: 'varchar',
    nullable: false,
    maxLength: 16,
    rules: { minLength: 1 },
  },
  {
    name: 'universe',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'periodStart',
    type: 'date',
    nullable: false,
  },
  {
    name: 'periodEnd',
    type: 'date',
    nullable: false,
  },
  {
    name: 'rebalance',
    type: 'varchar',
    nullable: false,
    maxLength: 16,
    rules: { minLength: 1 },
  },
  {
    name: 'params',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['QUEUED', 'RUNNING', 'DONE', 'FAILED'],
  },
  {
    name: 'currentStep',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'error',
    type: 'text',
    nullable: true,
  },
  {
    name: 'startedAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'finishedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'backtestResults',
    type: 'relation',
    cardinality: 'many',
    target: () => GapFinderBacktestResultFieldSchema,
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
