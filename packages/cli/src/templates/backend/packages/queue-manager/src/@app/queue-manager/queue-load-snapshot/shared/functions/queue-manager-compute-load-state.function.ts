import {
  QUEUE_LOAD_BUSY_THRESHOLD,
  QUEUE_LOAD_STATE,
  type QueueLoadState,
} from '../queue-load.constants.js';
import {
  queueManagerComputeOccupancy,
  type QueueLoadOccupancyRow,
} from './queue-manager-compute-occupancy.function.js';
import {
  queueManagerComputePendingTrend,
  type QueueLoadPendingRow,
} from './queue-manager-compute-pending-trend.function.js';
import { queueManagerSelectLatestLoadRows } from './queue-manager-select-latest-load-rows.function.js';

export type QueueLoadStateRow = QueueLoadOccupancyRow & QueueLoadPendingRow & { slots: number };

/** Null for a queue without rows; otherwise the state from occupancy and the pending trend. */
export const queueManagerComputeLoadState = (
  rows: readonly QueueLoadStateRow[],
): QueueLoadState | null => {
  const [latest] = queueManagerSelectLatestLoadRows(rows, 1);
  if (!latest) return null;

  const occupancy = queueManagerComputeOccupancy(rows);
  if (latest.slots === 0 || occupancy === null) return QUEUE_LOAD_STATE.NO_WORKERS;

  if (occupancy < QUEUE_LOAD_BUSY_THRESHOLD) return QUEUE_LOAD_STATE.RELAXED;

  return queueManagerComputePendingTrend(rows)?.isPendingGrowing
    ? QUEUE_LOAD_STATE.SATURATED
    : QUEUE_LOAD_STATE.BUSY;
};
