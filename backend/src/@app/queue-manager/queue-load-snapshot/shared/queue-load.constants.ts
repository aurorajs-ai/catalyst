/** Occupancy at or above this ratio stops a queue from being RELAXED. Fixed, not configurable. */
export const QUEUE_LOAD_BUSY_THRESHOLD = 0.7;

/** Rows (5-minute buckets) behind the "last hour" occupancy and drain time. */
export const QUEUE_LOAD_OCCUPANCY_ROWS = 12;

/** Distance between the latest row and the row its pending count is compared with. */
export const QUEUE_LOAD_TREND_WINDOW_MS = 60 * 60_000;

export const QUEUE_LOAD_STATE = {
  RELAXED: 'RELAXED',
  BUSY: 'BUSY',
  SATURATED: 'SATURATED',
  NO_WORKERS: 'NO_WORKERS',
} as const;

export type QueueLoadState = (typeof QUEUE_LOAD_STATE)[keyof typeof QUEUE_LOAD_STATE];
