export interface QueueLoadWorstCandidate {
  occupancy: number | null;
  pending: number;
}

/** The bottleneck: highest occupancy, ties by larger pending. Never an average. */
export const queueManagerPickWorstQueue = <T extends QueueLoadWorstCandidate>(
  queues: readonly T[],
): T | null => {
  let worst: T | null = null;

  for (const queue of queues) {
    if (queue.occupancy === null) continue;
    if (worst === null || worst.occupancy === null) {
      worst = queue;
      continue;
    }
    const isHigher = queue.occupancy > worst.occupancy;
    const isTieWithMorePending =
      queue.occupancy === worst.occupancy && queue.pending > worst.pending;
    if (isHigher || isTieWithMorePending) worst = queue;
  }

  return worst;
};
