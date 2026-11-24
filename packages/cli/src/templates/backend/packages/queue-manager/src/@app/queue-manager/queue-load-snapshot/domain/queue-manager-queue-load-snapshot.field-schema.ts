/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager/queue-load-snapshot.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for QueueManagerQueueLoadSnapshot, derived from blueprint/queue-manager/queue-load-snapshot.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const QueueManagerQueueLoadSnapshotFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'rowId',
    type: 'bigint',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'queueName',
    type: 'varchar',
    nullable: false,
    maxLength: 127,
    rules: { minLength: 1 },
  },
  {
    name: 'bucketStart',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'bucketEnd',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'completedJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'failedJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'completedBusyMs',
    type: 'bigint',
    nullable: false,
  },
  {
    name: 'failedBusyMs',
    type: 'bigint',
    nullable: false,
  },
  {
    name: 'maxJobDurationMs',
    type: 'bigint',
    nullable: true,
  },
  {
    name: 'queueWaitMs',
    type: 'bigint',
    nullable: false,
  },
  {
    name: 'maxQueueWaitMs',
    type: 'bigint',
    nullable: true,
  },
  {
    name: 'retriedJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'retryAttempts',
    type: 'int',
    nullable: false,
  },
  {
    name: 'stalledJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'hasPossibleRetentionLoss',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'waitingJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'prioritizedJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'activeJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'delayedJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'waitingChildrenJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'pausedJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'retainedCompletedJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'retainedFailedJobs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'isPaused',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'concurrency',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'workers',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'slots',
    type: 'int',
    nullable: false,
  },
  {
    name: 'capacityMs',
    type: 'bigint',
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
];
