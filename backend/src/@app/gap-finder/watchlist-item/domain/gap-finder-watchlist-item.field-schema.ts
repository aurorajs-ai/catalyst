/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderWatchlistItem, derived from cliter/gap-finder/watchlist-item.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderWatchlistItemFieldSchema: FieldSchema[] = [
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
    enumOptions: ['WAITING', 'ALERTED', 'CONVERTED', 'ARCHIVED'],
  },
  {
    name: 'nextEarnings',
    type: 'date',
    nullable: true,
  },
  {
    name: 'notes',
    type: 'text',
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
