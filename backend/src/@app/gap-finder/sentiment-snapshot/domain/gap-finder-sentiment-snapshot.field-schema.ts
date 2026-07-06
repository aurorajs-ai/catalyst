/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderSentimentSnapshot, derived from cliter/gap-finder/sentiment-snapshot.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderSentimentSnapshotFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'scope',
    type: 'enum',
    nullable: false,
    enumOptions: ['MARKET', 'SECTOR', 'ASSET'],
  },
  {
    name: 'scopeKey',
    type: 'varchar',
    nullable: false,
    maxLength: 36,
    rules: { minLength: 1 },
  },
  {
    name: 'snapshotDate',
    type: 'date',
    nullable: false,
  },
  {
    name: 'vix',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'vixTermRatio',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'putCall',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'aaiiSpread',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'hySpread',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'breadthPctAbove200ma',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'relStrength3m',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'etfFlows1m',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'newsSentiment',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'socialBullRatio',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'mentionVolume',
    type: 'int',
    nullable: true,
  },
  {
    name: 'shortInterestPct',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'daysToCover',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'ivRank',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'revisionRatio',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'insiderNetBuys',
    type: 'int',
    nullable: true,
  },
  {
    name: 'compositeScore',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'percentile1y',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'raw',
    type: 'jsonb',
    nullable: true,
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
