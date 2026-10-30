/**
 * Wire shapes of `queueManagerGetQueueLoad` / `queueManagerGetQueueLoadHistory`
 * (`backend/src/@api/queue-manager/flows/graphql/queue-manager.graphql`) and the
 * label contracts the pure ECharts builders take.
 */

export const QUEUE_LOAD_STATE = {
  RELAXED: 'RELAXED',
  BUSY: 'BUSY',
  SATURATED: 'SATURATED',
  NO_WORKERS: 'NO_WORKERS',
} as const;

export type QueueLoadState = (typeof QUEUE_LOAD_STATE)[keyof typeof QUEUE_LOAD_STATE];

export const QUEUE_LOAD_HISTORY_RANGE = {
  DAY_1: 'DAY_1',
  DAYS_7: 'DAYS_7',
  DAYS_15: 'DAYS_15',
  DAYS_30: 'DAYS_30',
} as const;

export type QueueLoadHistoryRange =
  (typeof QUEUE_LOAD_HISTORY_RANGE)[keyof typeof QUEUE_LOAD_HISTORY_RANGE];

export interface QueueLoadRangeOption {
  range: QueueLoadHistoryRange;
  /** Transloco key (scope `queue-manager`) of the selector label. */
  labelKey: string;
}

/** The tile selector, in display order. */
export const QUEUE_LOAD_RANGE_OPTIONS: readonly QueueLoadRangeOption[] = [
  { range: QUEUE_LOAD_HISTORY_RANGE.DAY_1, labelKey: 'queue-manager.load.range.Day1' },
  { range: QUEUE_LOAD_HISTORY_RANGE.DAYS_7, labelKey: 'queue-manager.load.range.Days7' },
  { range: QUEUE_LOAD_HISTORY_RANGE.DAYS_15, labelKey: 'queue-manager.load.range.Days15' },
  { range: QUEUE_LOAD_HISTORY_RANGE.DAYS_30, labelKey: 'queue-manager.load.range.Days30' },
];

/** Transloco key (scope `queue-manager`) of each state label. */
export const QUEUE_LOAD_STATE_LABEL_KEY: Record<QueueLoadState, string> = {
  RELAXED: 'queue-manager.load.state.Relaxed',
  BUSY: 'queue-manager.load.state.Busy',
  SATURATED: 'queue-manager.load.state.Saturated',
  NO_WORKERS: 'queue-manager.load.state.NoWorkers',
};

export interface QueueLoad {
  queueName: string;
  measuredAt: string | null;
  /** Ratio (0..1, may exceed 1); null while the queue has no snapshot yet. */
  occupancy: number | null;
  state: QueueLoadState | null;
  pending: number;
  isPendingGrowing: boolean;
  timeToDrainMs: number | null;
  slots: number;
  hasPossibleRetentionLoss: boolean;
}

export interface QueueLoadOverview {
  queues: QueueLoad[];
  worst: QueueLoad | null;
}

export interface QueueLoadHistoryPoint {
  at: string;
  occupancy: number | null;
}

export interface QueueLoadHistorySeries {
  queueName: string;
  points: QueueLoadHistoryPoint[];
}

/** One already-translated label per state, so the pure builders stay free of Transloco. */
export type QueueLoadStateLabels = Record<QueueLoadState, string>;
