/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for SapIntegrationSapPullSource, derived from blueprint/sap-integration/sap-pull-source.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const SapIntegrationSapPullSourceFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'businessObjectCode',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'service',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'entitySet',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'keyField',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'expand',
    type: 'varchar',
    nullable: true,
    maxLength: 1024,
  },
  {
    name: 'select',
    type: 'varchar',
    nullable: true,
    maxLength: 2048,
  },
  {
    name: 'creationDateField',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'creationTimeField',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'changeDateField',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'changeTimeField',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'pageSize',
    type: 'int',
    nullable: false,
  },
  {
    name: 'intervalMinutes',
    type: 'int',
    nullable: false,
  },
  {
    name: 'overlapSeconds',
    type: 'int',
    nullable: false,
  },
  {
    name: 'maxAttempts',
    type: 'int',
    nullable: false,
  },
  {
    name: 'retentionDays',
    type: 'int',
    nullable: false,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'watermarkDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'watermarkTime',
    type: 'varchar',
    nullable: true,
    maxLength: 8,
  },
  {
    name: 'creationWatermarkDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'creationWatermarkTime',
    type: 'varchar',
    nullable: true,
    maxLength: 8,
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
