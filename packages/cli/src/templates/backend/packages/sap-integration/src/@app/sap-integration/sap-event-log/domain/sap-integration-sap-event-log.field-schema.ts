/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for SapIntegrationSapEventLog, derived from blueprint/sap-integration/sap-event-log.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const SapIntegrationSapEventLogFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'eventId',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'type',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'time',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'source',
    type: 'varchar',
    nullable: false,
    maxLength: 510,
    rules: { minLength: 1 },
  },
  {
    name: 'payload',
    type: 'json',
    nullable: true,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['RECEIVED', 'PROCESSED', 'DEAD_LETTERED'],
  },
  {
    name: 'attempts',
    type: 'int',
    nullable: false,
  },
  {
    name: 'lastAttemptAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'connectionId',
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
