/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyFieldSchema } from '@app/gap-finder/study';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderStudyRun, derived from cliter/gap-finder/study-run.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderStudyRunFieldSchema: FieldSchema[] = [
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
    name: 'origin',
    type: 'enum',
    nullable: false,
    enumOptions: ['MANUAL', 'IDEA', 'SPECIAL_SITUATION', 'REQUARTERLY'],
  },
  {
    name: 'note',
    type: 'text',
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
    type: 'enum',
    nullable: true,
    enumOptions: ['INGESTION', 'PEERS', 'CALCULATION', 'SENTIMENT', 'AI_ANALYSIS', 'PERSISTENCE'],
  },
  {
    name: 'studyId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'study',
    type: 'relation',
    cardinality: 'one',
    target: () => GapFinderStudyFieldSchema,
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
