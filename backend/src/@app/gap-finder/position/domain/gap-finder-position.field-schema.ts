/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision';
import { GapFinderPositionEventFieldSchema } from '@app/gap-finder/position-event';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderPosition, derived from cliter/gap-finder/position.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderPositionFieldSchema: FieldSchema[] = [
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
    name: 'decisionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'decision',
    type: 'relation',
    cardinality: 'one',
    target: () => GapFinderDecisionFieldSchema,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['OPEN', 'CLOSED'],
  },
  {
    name: 'openedAt',
    type: 'date',
    nullable: true,
  },
  {
    name: 'closedAt',
    type: 'date',
    nullable: true,
  },
  {
    name: 'exitReason',
    type: 'enum',
    nullable: true,
    enumOptions: [
      'THESIS_FULFILLED',
      'KILL_CRITERION',
      'STOP',
      'BETTER_OPPORTUNITY',
      'MISTAKE_ADMITTED',
      'LIQUIDITY_NEED',
    ],
  },
  {
    name: 'exitKillCriterion',
    type: 'text',
    nullable: true,
  },
  {
    name: 'realizedPnl',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'realizedPnlPct',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'benchmarkSectorReturnPct',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'benchmarkMarketReturnPct',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'alphaVsSectorPct',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'alphaVsMarketPct',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'positionEvents',
    type: 'relation',
    cardinality: 'many',
    target: () => GapFinderPositionEventFieldSchema,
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
