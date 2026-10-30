import type { QueueRetentionPolicy } from '@app/queue-manager/domain/ports/index.js';

export interface QueueRetentionLossInput {
  completedJobs: number;
  failedJobs: number;
  /** Job ids found in a finished set whose hash had already gone. */
  missingJobHashes: number;
  bucketStart: Date;
  bucketEnd: Date;
  retention: QueueRetentionPolicy;
}

/**
 * True when jobs of the window may have been trimmed by retention before the sweep read them.
 * It flags the row; it does not correct it. BullMQ retention ages are in seconds.
 */
export const queueManagerHasPossibleRetentionLoss = (input: QueueRetentionLossInput): boolean => {
  const { completed, failed } = input.retention;

  const completedAtLimit = completed?.count !== undefined && input.completedJobs >= completed.count;
  const failedAtLimit = failed?.count !== undefined && input.failedJobs >= failed.count;

  const ages = [completed?.age, failed?.age].filter((age): age is number => age !== undefined);
  const windowOlderThanRetention =
    ages.length > 0 &&
    input.bucketStart.getTime() < input.bucketEnd.getTime() - Math.min(...ages) * 1000;

  return (
    completedAtLimit || failedAtLimit || windowOlderThanRetention || input.missingJobHashes > 0
  );
};
