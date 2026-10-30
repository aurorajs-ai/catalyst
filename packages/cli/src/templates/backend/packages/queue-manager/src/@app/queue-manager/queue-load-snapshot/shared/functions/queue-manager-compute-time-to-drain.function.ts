import { QUEUE_LOAD_OCCUPANCY_ROWS } from '../queue-load.constants.js';
import {
  queueManagerComputePendingTrend,
  type QueueLoadPendingRow,
} from './queue-manager-compute-pending-trend.function.js';
import { queueManagerSelectLatestLoadRows } from './queue-manager-select-latest-load-rows.function.js';

export type QueueLoadDrainRow = QueueLoadPendingRow & {
  completedJobs: number;
  failedJobs: number;
  completedBusyMs: number;
  failedBusyMs: number;
  slots: number;
};

/**
 * Milliseconds to empty the pending backlog: pending x mean job duration / slots, over the
 * latest 12 rows. Null when it cannot be computed (no rows, no slots, or pending with no
 * finished job to take a mean from); 0 when nothing is pending.
 */
export const queueManagerComputeTimeToDrain = (
  rows: readonly QueueLoadDrainRow[],
): number | null => {
  const latestRows = queueManagerSelectLatestLoadRows(rows, QUEUE_LOAD_OCCUPANCY_ROWS);
  const [latest] = latestRows;
  const trend = queueManagerComputePendingTrend(rows);
  if (!latest || !trend || latest.slots === 0) return null;
  if (trend.pending === 0) return 0;

  const jobs = latestRows.reduce((total, row) => total + row.completedJobs + row.failedJobs, 0);
  if (jobs === 0) return null;

  const busyMs = latestRows.reduce(
    (total, row) => total + row.completedBusyMs + row.failedBusyMs,
    0,
  );
  return (trend.pending * (busyMs / jobs)) / latest.slots;
};
