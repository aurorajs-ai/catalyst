/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager/queue-load-snapshot.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class QueueManagerQueueLoadSnapshotDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier for the snapshot row. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Unique sequential identifier for internal database operations. Auto-incremented integer used for ordering and optimized queries. Not exposed in the API.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Registered name of the measured queue. Unique together with bucketStart, so a double sweep of the same bucket fails on insert instead of counting its jobs twice.',
  })
  queueName: string;

  @ApiProperty({
    type: String,
    description:
      'Exclusive start of the measured window. Equals bucketEnd of the previous row of the same queue, so consecutive rows are contiguous; after a downtime the row spans the whole gap instead of inventing rows for a period with no process running.',
  })
  bucketStart: string;

  @ApiProperty({
    type: String,
    description:
      'Inclusive end of the measured window, aligned to 5 minutes. The bucket duration is derived from bucketStart and bucketEnd, never stored.',
  })
  bucketEnd: string;

  @ApiProperty({
    type: Number,
    description:
      'Jobs that finished as completed inside the window. A job is attributed whole to the bucket where it finishes, even if it started earlier. Summed to get throughput per hour or day.',
  })
  completedJobs: number;

  @ApiProperty({
    type: Number,
    description:
      'Jobs that finished as failed inside the window, meaning their attempts were exhausted. Summed to get the failure rate per hour or day.',
  })
  failedJobs: number;

  @ApiProperty({
    type: Number,
    description:
      'Sum in milliseconds of finishedOn minus processedOn over the completed jobs of the window. Worker time spent on successful jobs; the numerator of occupancy together with failedBusyMs.',
  })
  completedBusyMs: number;

  @ApiProperty({
    type: Number,
    description:
      'Sum in milliseconds of finishedOn minus processedOn over the failed jobs of the window. Worker time spent on jobs that ended in failure; the numerator of occupancy together with completedBusyMs.',
  })
  failedBusyMs: number;

  @ApiProperty({
    type: Number,
    description:
      'Longest finishedOn minus processedOn in milliseconds among the jobs finished in the window. Null when no job finished. The maximum of maxima stays exact when rolled up to hours or days.',
  })
  maxJobDurationMs?: number;

  @ApiProperty({
    type: Number,
    description:
      'Sum in milliseconds of processedOn minus timestamp minus delay over the first-attempt jobs finished in the window. Retried jobs are excluded because BullMQ overwrites processedOn and delay on every attempt, which would mix retries into the wait.',
  })
  queueWaitMs: number;

  @ApiProperty({
    type: Number,
    description:
      'Longest queue wait in milliseconds among the first-attempt jobs finished in the window. Null when the window holds no first-attempt job.',
  })
  maxQueueWaitMs?: number;

  @ApiProperty({
    type: Number,
    description:
      'Finished jobs that needed more than one attempt (atm greater than 1). The wait sample size is completedJobs plus failedJobs minus retriedJobs.',
  })
  retriedJobs: number;

  @ApiProperty({
    type: Number,
    description:
      'Sum of attempts made minus one over the finished jobs. Shows how much busy time of earlier attempts this measurement cannot see, so occupancy of a queue that retries reads low by that amount.',
  })
  retryAttempts: number;

  @ApiProperty({
    type: Number,
    description:
      'Finished jobs whose stalled counter is greater than zero. Flags crashed or blocked workers.',
  })
  stalledJobs: number;

  @ApiProperty({
    type: Boolean,
    description:
      'True when jobs of the window may have been trimmed from the retained completed or failed sets before the sweep read them: a set at its retention count, a window older than the smaller retention age, or a job hash that no longer exists. It flags the doubt, it does not correct the numbers.',
  })
  hasPossibleRetentionLoss: boolean;

  @ApiProperty({
    type: Number,
    description:
      'Jobs waiting at sweep time. Gauge: aggregates by max, min or last. Pending jobs are waitingJobs plus prioritizedJobs, derived at read time.',
  })
  waitingJobs: number;

  @ApiProperty({
    type: Number,
    description:
      'Prioritized jobs waiting at sweep time. Gauge, summed with waitingJobs to get the pending backlog.',
  })
  prioritizedJobs: number;

  @ApiProperty({
    type: Number,
    description: 'Jobs being processed at sweep time. Gauge.',
  })
  activeJobs: number;

  @ApiProperty({
    type: Number,
    description: 'Jobs scheduled for later or waiting for a retry backoff at sweep time. Gauge.',
  })
  delayedJobs: number;

  @ApiProperty({
    type: Number,
    description: 'Jobs waiting for their children to finish at sweep time. Gauge.',
  })
  waitingChildrenJobs: number;

  @ApiProperty({
    type: Number,
    description: 'Jobs held by a paused queue at sweep time. Gauge.',
  })
  pausedJobs: number;

  @ApiProperty({
    type: Number,
    description:
      'Size of the retained completed set at sweep time. Shows how close the set is to its retention count, which is when jobs start being evicted before they can be read.',
  })
  retainedCompletedJobs: number;

  @ApiProperty({
    type: Number,
    description:
      'Size of the retained failed set at sweep time. Shows how close the set is to its retention count, which is when jobs start being evicted before they can be read.',
  })
  retainedFailedJobs: number;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the queue was paused at sweep time. Explains zero throughput together with a growing backlog.',
  })
  isPaused: boolean;

  @ApiProperty({
    type: Number,
    description:
      'Concurrency declared by the queue worker, from the single declaration in the queue constants. One worker process runs this many jobs at once.',
  })
  concurrency: number;

  @ApiProperty({
    type: Number,
    description:
      'Worker processes connected to the queue at sweep time. Zero means nobody is consuming the queue, which the read model reports as NO_WORKERS instead of dividing by a zero capacity.',
  })
  workers: number;

  @ApiProperty({
    type: Number,
    description:
      'Jobs the queue can process at once at sweep time: concurrency times workers. Zero when no worker is connected.',
  })
  slots: number;

  @ApiProperty({
    type: Number,
    description:
      'Worker time available during the window in milliseconds: slots times the bucket duration. Denominator of occupancy, kept as a sum so occupancy is a ratio of two sums at any granularity. Uses the real duration of the row, so a gap row after downtime stays arithmetically correct.',
  })
  capacityMs: number;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the row was inserted. Automatically set on creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp stamped by the generated create path. Never changes afterwards because rows are insert-only.',
  })
  updatedAt?: string;
}
