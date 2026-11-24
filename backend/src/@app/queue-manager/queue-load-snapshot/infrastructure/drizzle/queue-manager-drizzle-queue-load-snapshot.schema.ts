/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager/queue-load-snapshot.module.yaml
 */
import {
  bigint,
  boolean,
  integer,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const queueManagerQueueLoadSnapshotTable = pgTable(
  'queue_manager_queue_load_snapshot',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    queueName: varchar('queue_name', { length: 127 }).notNull(),
    bucketStart: timestamp('bucket_start', { mode: 'string', withTimezone: true }).notNull(),
    bucketEnd: timestamp('bucket_end', { mode: 'string', withTimezone: true }).notNull(),
    completedJobs: integer('completed_jobs').notNull(),
    failedJobs: integer('failed_jobs').notNull(),
    completedBusyMs: bigint('completed_busy_ms', { mode: 'number' }).notNull(),
    failedBusyMs: bigint('failed_busy_ms', { mode: 'number' }).notNull(),
    maxJobDurationMs: bigint('max_job_duration_ms', { mode: 'number' }),
    queueWaitMs: bigint('queue_wait_ms', { mode: 'number' }).notNull(),
    maxQueueWaitMs: bigint('max_queue_wait_ms', { mode: 'number' }),
    retriedJobs: integer('retried_jobs').notNull(),
    retryAttempts: integer('retry_attempts').notNull(),
    stalledJobs: integer('stalled_jobs').notNull(),
    hasPossibleRetentionLoss: boolean('has_possible_retention_loss').notNull(),
    waitingJobs: integer('waiting_jobs').notNull(),
    prioritizedJobs: integer('prioritized_jobs').notNull(),
    activeJobs: integer('active_jobs').notNull(),
    delayedJobs: integer('delayed_jobs').notNull(),
    waitingChildrenJobs: integer('waiting_children_jobs').notNull(),
    pausedJobs: integer('paused_jobs').notNull(),
    retainedCompletedJobs: integer('retained_completed_jobs').notNull(),
    retainedFailedJobs: integer('retained_failed_jobs').notNull(),
    isPaused: boolean('is_paused').notNull(),
    concurrency: smallint('concurrency').notNull(),
    workers: smallint('workers').notNull(),
    slots: integer('slots').notNull(),
    capacityMs: bigint('capacity_ms', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('queue_manager_queue_load_snapshot_row_id').on(table.rowId),
    uniqueIndex('queue_manager_queue_load_snapshot_queue_bucket').on(
      table.queueName,
      table.bucketStart,
    ),
  ],
);
