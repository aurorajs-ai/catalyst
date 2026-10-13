import { type StatusColorMap } from '@aurora';

/**
 * Color policy for the production order lifecycle, shared by the header (campaign) and the
 * position (batch) — the position enum is a subset of the header one, so a single map serves both.
 */
export const PRODUCTION_ORDER_STATUS_COLORS: StatusColorMap = {
  PENDING: 'gray',
  PROVISIONED: 'orange',
  CANCELLED: 'red',
  IN_PROGRESS: 'purple',
  ON_HOLD: 'amber',
  DONE: 'blue',
};

/** Color policy for the lifecycle of a production event. */
export const PRODUCTION_EVENT_STATUS_COLORS: StatusColorMap = {
  IN_PROGRESS: 'purple',
  DONE: 'gray',
};

/** Color policy for the reason a production event stopped. */
export const PRODUCTION_EVENT_TYPE_STOP_COLORS: StatusColorMap = {
  PROCESS_COMPLETED: 'green',
  WORK_STOP: 'orange',
  ISSUE: 'red',
  OTHER: 'gray',
};
