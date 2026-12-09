/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for SapIntegrationSapPullRecord, derived from blueprint/sap-integration/sap-pull-record.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const SapIntegrationSapPullRecordFieldSchema: FieldSchema[] = [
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
    name: 'sapKey',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'payload',
    type: 'jsonb',
    nullable: false,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['PENDING', 'PROCESSED', 'FAILED'],
  },
  {
    name: 'attempts',
    type: 'int',
    nullable: false,
  },
  {
    name: 'errorMessage',
    type: 'text',
    nullable: true,
  },
  {
    name: 'processedAt',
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
