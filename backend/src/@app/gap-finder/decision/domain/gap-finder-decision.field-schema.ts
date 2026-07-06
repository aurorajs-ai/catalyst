/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { GapFinderDecisionReviewFieldSchema } from '@app/gap-finder/decision-review';
import { GapFinderStudyFieldSchema } from '@app/gap-finder/study';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderDecision, derived from cliter/gap-finder/decision.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderDecisionFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'studyId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'study',
    type: 'relation',
    cardinality: 'one',
    target: () => GapFinderStudyFieldSchema,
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
    name: 'outcome',
    type: 'enum',
    nullable: false,
    enumOptions: ['DISCARD', 'WAIT', 'ENTER'],
  },
  {
    name: 'comment',
    type: 'text',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'discardCategory',
    type: 'enum',
    nullable: true,
    enumOptions: ['DEBT', 'MOAT', 'VALUATION', 'COMPLEXITY', 'SECTOR', 'OTHER'],
  },
  {
    name: 'waitKind',
    type: 'enum',
    nullable: true,
    enumOptions: ['VALUATION', 'TIMING'],
  },
  {
    name: 'interestPriceLow',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
  },
  {
    name: 'interestPriceHigh',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
  },
  {
    name: 'ownThesis',
    type: 'text',
    nullable: true,
  },
  {
    name: 'killCriteria',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'priceAtDecision',
    type: 'decimal',
    nullable: false,
    decimals: [12, 4],
  },
  {
    name: 'benchmarkSector',
    type: 'varchar',
    nullable: true,
    maxLength: 16,
  },
  {
    name: 'benchmarkMarket',
    type: 'varchar',
    nullable: true,
    maxLength: 16,
  },
  {
    name: 'decisionReviews',
    type: 'relation',
    cardinality: 'many',
    target: () => GapFinderDecisionReviewFieldSchema,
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
