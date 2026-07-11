/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderInvestmentIdea, derived from cliter/gap-finder/investment-idea.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderInvestmentIdeaFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'ticker',
    type: 'varchar',
    nullable: false,
    maxLength: 16,
    rules: { minLength: 1 },
  },
  {
    name: 'source',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'investor',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'action',
    type: 'enum',
    nullable: false,
    enumOptions: ['NEW_BUY', 'ADD', 'TRIM', 'EXIT'],
  },
  {
    name: 'capturedAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'raw',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'isStudied',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'discardCategory',
    type: 'enum',
    nullable: true,
    enumOptions: [
      'TOO_EXPENSIVE',
      'DONT_UNDERSTAND_BUSINESS',
      'WEAK_MOAT',
      'EXCESSIVE_DEBT',
      'MACRO_TIMING',
    ],
  },
  {
    name: 'discardComment',
    type: 'text',
    nullable: true,
  },
  {
    name: 'discardedAt',
    type: 'dateTime',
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
