/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderDecisionReview, derived from cliter/gap-finder/decision-review.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderDecisionReviewFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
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
    name: 'horizonMonths',
    type: 'int',
    nullable: false,
  },
  {
    name: 'assetReturnPct',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'sectorReturnPct',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'marketReturnPct',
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
    name: 'rangeReached',
    type: 'boolean',
    nullable: true,
  },
  {
    name: 'computedAt',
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
