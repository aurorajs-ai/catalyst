import { QUEUE_LOAD_OCCUPANCY_ROWS } from '../queue-load.constants.js';
import { queueManagerSelectLatestLoadRows } from './queue-manager-select-latest-load-rows.function.js';

export interface QueueLoadOccupancyRow {
  bucketEnd: string;
  completedBusyMs: number;
  failedBusyMs: number;
  capacityMs: number;
}

/**
 * Busy time over capacity across the latest 12 rows, as a ratio (fewer rows are allowed).
 * Null when there is no capacity to divide by (no rows, or no workers in the whole window).
 */
export const queueManagerComputeOccupancy = (
  rows: readonly QueueLoadOccupancyRow[],
): number | null => {
  const latest = queueManagerSelectLatestLoadRows(rows, QUEUE_LOAD_OCCUPANCY_ROWS);

  const busyMs = latest.reduce((total, row) => total + row.completedBusyMs + row.failedBusyMs, 0);
  const capacityMs = latest.reduce((total, row) => total + row.capacityMs, 0);

  return capacityMs === 0 ? null : busyMs / capacityMs;
};
