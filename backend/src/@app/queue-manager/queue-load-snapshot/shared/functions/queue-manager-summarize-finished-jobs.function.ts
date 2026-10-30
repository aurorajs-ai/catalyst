import type {
  QueueLoadFinishedJob,
  QueueLoadMeasurement,
} from '@app/queue-manager/domain/ports/index.js';

export interface QueueLoadFinishedJobsSummary {
  completedJobs: number;
  failedJobs: number;
  completedBusyMs: number;
  failedBusyMs: number;
  maxJobDurationMs: number | null;
  queueWaitMs: number;
  maxQueueWaitMs: number | null;
  retriedJobs: number;
  retryAttempts: number;
  stalledJobs: number;
}

const durationMs = (job: QueueLoadFinishedJob): number | null =>
  job.processedOn === null || job.finishedOn === null ? null : job.finishedOn - job.processedOn;

const sumBusyMs = (jobs: QueueLoadFinishedJob[]): number =>
  jobs.reduce((total, job) => total + (durationMs(job) ?? 0), 0);

/**
 * Reduces the jobs finished in one bucket to the measured columns of a load snapshot.
 *
 * `processedOn` is the start of the LAST attempt and `delay` the last backoff, so only a
 * first-attempt job has a meaningful wait; the busy time of earlier attempts is unmeasurable.
 */
export const queueManagerSummarizeFinishedJobs = (
  measurement: Pick<QueueLoadMeasurement, 'completed' | 'failed'>,
): QueueLoadFinishedJobsSummary => {
  const finished = [...measurement.completed, ...measurement.failed];

  const durations = finished
    .map(durationMs)
    .filter((duration): duration is number => duration !== null);

  // A promoted delayed job starts before its delay elapses: its wait is 0, not negative.
  const waits = finished
    .filter((job) => job.attemptsMade <= 1 && job.processedOn !== null)
    .map((job) => Math.max(0, (job.processedOn ?? 0) - job.timestamp - job.delay));

  const retried = finished.filter((job) => job.attemptsMade > 1);

  return {
    completedJobs: measurement.completed.length,
    failedJobs: measurement.failed.length,
    completedBusyMs: sumBusyMs(measurement.completed),
    failedBusyMs: sumBusyMs(measurement.failed),
    maxJobDurationMs: durations.length > 0 ? Math.max(...durations) : null,
    queueWaitMs: waits.reduce((total, wait) => total + wait, 0),
    maxQueueWaitMs: waits.length > 0 ? Math.max(...waits) : null,
    retriedJobs: retried.length,
    retryAttempts: retried.reduce((total, job) => total + job.attemptsMade - 1, 0),
    stalledJobs: finished.filter((job) => job.stalledCount > 0).length,
  };
};
