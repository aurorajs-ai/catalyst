/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderStudy, derived from cliter/gap-finder/study.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderStudyFieldSchema: FieldSchema[] = [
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
    name: 'studyDate',
    type: 'date',
    nullable: false,
  },
  {
    name: 'price',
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
    name: 'enterpriseValue',
    type: 'decimal',
    nullable: true,
    decimals: [18, 2],
  },
  {
    name: 'peTtm',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'peFwd',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'evEbitda',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'evSales',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'pFcf',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'peg',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'fcfYield',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'netDebtEbitda',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'debtEquity',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'interestCoverage',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'peerMedianPeFwd',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'peerMedianEvEbitda',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'peerMedianNetDebtEbitda',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'sectorAvgPe',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'marketAvgPe',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'marketSentimentPct',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'sectorSentimentPct',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'assetSentimentPct',
    type: 'decimal',
    nullable: true,
    decimals: [10, 4],
  },
  {
    name: 'sentimentContext',
    type: 'text',
    nullable: true,
  },
  {
    name: 'compositeScore',
    type: 'decimal',
    nullable: false,
    decimals: [10, 4],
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
    name: 'fairValueLow',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
  },
  {
    name: 'fairValueBase',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
  },
  {
    name: 'fairValueHigh',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
  },
  {
    name: 'upsideBasePct',
    type: 'decimal',
    nullable: true,
    decimals: [8, 4],
  },
  {
    name: 'thesisSummary',
    type: 'text',
    nullable: true,
  },
  {
    name: 'sectorOutlook',
    type: 'text',
    nullable: true,
  },
  {
    name: 'fullReport',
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
