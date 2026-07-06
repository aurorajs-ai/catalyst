/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderStudyRunFieldSchema } from '@app/gap-finder/study-run';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderAiUsage, derived from cliter/gap-finder/ai-usage.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderAiUsageFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'calledAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'provider',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'model',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'task',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'inputTokens',
    type: 'int',
    nullable: true,
  },
  {
    name: 'outputTokens',
    type: 'int',
    nullable: true,
  },
  {
    name: 'cachedTokens',
    type: 'int',
    nullable: true,
  },
  {
    name: 'costUsd',
    type: 'decimal',
    nullable: true,
    decimals: [12, 6],
  },
  {
    name: 'studyRunId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'studyRun',
    type: 'relation',
    cardinality: 'one',
    target: () => GapFinderStudyRunFieldSchema,
  },
  {
    name: 'promptVersion',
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
