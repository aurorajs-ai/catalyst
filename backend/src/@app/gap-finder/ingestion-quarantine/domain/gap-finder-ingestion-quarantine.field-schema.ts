/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderIngestionQuarantine, derived from cliter/gap-finder/ingestion-quarantine.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderIngestionQuarantineFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'source',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'payload',
    type: 'jsonb',
    nullable: false,
  },
  {
    name: 'ruleViolated',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'isResolved',
    type: 'boolean',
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
