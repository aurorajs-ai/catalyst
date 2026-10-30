import { QUEUE_LOAD_STATE, type QueueLoad, type QueueLoadState } from './queue-load.types';

/** Display formatting only: the load arithmetic lives in the backend. */

export const NO_VALUE_TEXT = '—';

const MS_PER_SECOND = 1_000;
const SECONDS_PER_HOUR = 3_600;
const SECONDS_PER_MINUTE = 60;

/** Ratio to percentage with one decimal, so 69.6 % is never shown as 70 % next to "Holgada". */
export function toPercent(ratio: number): number {
  return Math.round(ratio * 1000) / 10;
}

export function formatPercent(ratio: number | null): string {
  return ratio === null ? NO_VALUE_TEXT : `${toPercent(ratio)}%`;
}

export function formatTimeToDrain(timeToDrainMs: number | null): string {
  if (timeToDrainMs === null) {
    return NO_VALUE_TEXT;
  }
  const totalSeconds = Math.round(timeToDrainMs / MS_PER_SECOND);
  if (totalSeconds < SECONDS_PER_HOUR) {
    return `${totalSeconds} s`;
  }
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  return `${hours} h ${minutes} min`;
}

/** A queue without workers drains nothing, so it shares the saturated colour. */
const STATE_DOT_CLASS: Record<QueueLoadState, string> = {
  [QUEUE_LOAD_STATE.RELAXED]: 'bg-green-500',
  [QUEUE_LOAD_STATE.BUSY]: 'bg-amber-500',
  [QUEUE_LOAD_STATE.SATURATED]: 'bg-red-500',
  [QUEUE_LOAD_STATE.NO_WORKERS]: 'bg-red-500',
};

export function stateDotClass(state: QueueLoadState): string {
  return STATE_DOT_CLASS[state];
}

/** The per-queue list shows this many rows; the rest is reached by scrolling inside it. */
const QUEUE_LIST_VISIBLE_ROWS = 5;

export const QUEUE_LIST_ROW_HEIGHT_PX = 28;
export const QUEUE_LIST_VISIBLE_HEIGHT_PX = QUEUE_LIST_VISIBLE_ROWS * QUEUE_LIST_ROW_HEIGHT_PX;

/** Bars never get compressed to fit: the chart grows with the queue count, the wrapper scrolls. */
export function queueListHeightPx(queueCount: number): number {
  return queueCount * QUEUE_LIST_ROW_HEIGHT_PX;
}

/** Rank of a row: no workers is the most urgent condition, no data the least. */
function loadRank(queue: QueueLoad): number {
  if (queue.state === QUEUE_LOAD_STATE.NO_WORKERS) {
    return 0;
  }
  return queue.occupancy === null ? 2 : 1;
}

/**
 * Most urgent first: queues without workers, then occupancy descending, then queues with no data.
 * Ties go to the larger pending, then the name, so the order is stable between refreshes.
 */
export function sortQueuesByLoad(queues: QueueLoad[]): QueueLoad[] {
  return [...queues].sort(
    (a, b) =>
      loadRank(a) - loadRank(b) ||
      (b.occupancy ?? 0) - (a.occupancy ?? 0) ||
      b.pending - a.pending ||
      a.queueName.localeCompare(b.queueName),
  );
}
