/**
 * QueueLoadReaderPort — Aurora-owned contract to measure one queue over one time window.
 * Returns plain measurements; the adapter parses BullMQ's Redis hashes into these DTOs, so no
 * BullMQ shape crosses the domain boundary. The pure computations of the load snapshot
 * (busy time, queue wait, retries, retention loss) run over these DTOs, not over Redis.
 */
import type { QueueManagerJobCounts } from './queue-inspector.port.js';

/** Timing fields of one finished job, read from its Redis hash (never the job payload). */
export interface QueueLoadFinishedJob {
  /** Creation time, epoch ms. */
  timestamp: number;
  /** Delay set at creation; a retry backoff overwrites it. */
  delay: number;
  /** Start of the LAST attempt, epoch ms; BullMQ overwrites it on every attempt. */
  processedOn: number | null;
  finishedOn: number | null;
  attemptsMade: number;
  stalledCount: number;
}

export interface QueueLoadMeasurement {
  queueName: string;
  /** Jobs that completed with `finishedOn` inside the window. */
  completed: QueueLoadFinishedJob[];
  /** Jobs that failed with `finishedOn` inside the window. */
  failed: QueueLoadFinishedJob[];
  /** Job ids found in the sets whose hash no longer exists: evicted between the two reads. */
  missingJobHashes: number;
  /** Gauges at read time; `completed` and `failed` are the retained set sizes. */
  counts: QueueManagerJobCounts;
  workers: number;
  isPaused: boolean;
}

export const QUEUE_LOAD_READER_PORT = Symbol('QUEUE_LOAD_READER_PORT');

export interface IQueueLoadReaderPort {
  /** Measures the window (`windowStart`, `windowEnd`]: exclusive start, inclusive end. */
  measureQueueLoad(
    queueName: string,
    windowStart: Date,
    windowEnd: Date,
  ): Promise<QueueLoadMeasurement>;
}
