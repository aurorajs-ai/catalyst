/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderSourceRegistry, derived from cliter/gap-finder/source-registry.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderSourceRegistryFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'capabilities',
    type: 'jsonb',
    nullable: false,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'lastHealthcheck',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'lastLatencyMs',
    type: 'int',
    nullable: true,
  },
  {
    name: 'health',
    type: 'enum',
    nullable: false,
    enumOptions: ['HEALTHY', 'DEGRADED', 'DOWN', 'UNKNOWN'],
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
