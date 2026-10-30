import { QUEUE_LOAD_TREND_WINDOW_MS } from '../queue-load.constants.js';
import { queueManagerSelectLatestLoadRows } from './queue-manager-select-latest-load-rows.function.js';

export interface QueueLoadPendingRow {
  bucketEnd: string;
  waitingJobs: number;
  prioritizedJobs: number;
}

export interface QueueLoadPendingTrend {
  pending: number;
  isPendingGrowing: boolean;
}

const pendingOf = (row: QueueLoadPendingRow): number => row.waitingJobs + row.prioritizedJobs;

/**
 * Pending (waiting + prioritized) of the latest row against the row exactly 60 minutes before.
 * Without that reference row (first hour, or a gap) the backlog is not reported as growing.
 */
export const queueManagerComputePendingTrend = (
  rows: readonly QueueLoadPendingRow[],
): QueueLoadPendingTrend | null => {
  const [latest] = queueManagerSelectLatestLoadRows(rows, 1);
  if (!latest) return null;

  const referenceEnd = Date.parse(latest.bucketEnd) - QUEUE_LOAD_TREND_WINDOW_MS;
  const reference = rows.find((row) => Date.parse(row.bucketEnd) === referenceEnd);

  return {
    pending: pendingOf(latest),
    isPendingGrowing: reference !== undefined && pendingOf(latest) > pendingOf(reference),
  };
};
