import {
  formatPercent,
  formatTimeToDrain,
  QUEUE_LIST_ROW_HEIGHT_PX,
  QUEUE_LIST_VISIBLE_HEIGHT_PX,
  queueListHeightPx,
  sortQueuesByLoad,
  stateDotClass,
  toPercent,
} from './queue-load.derive';

import type { QueueLoad } from './queue-load.types';

describe('toPercent', () => {
  it('turns a ratio into a percentage with one decimal', () => {
    expect(toPercent(0.85)).toBe(85);
    expect(toPercent(0.6964)).toBe(69.6);
  });

  it('keeps values above 100 %', () => {
    expect(toPercent(1.2)).toBe(120);
  });
});

describe('formatTimeToDrain', () => {
  it('shows seconds below one hour', () => {
    expect(formatTimeToDrain(120_000)).toBe('120 s');
    expect(formatTimeToDrain(0)).toBe('0 s');
  });

  it('shows hours and minutes from one hour on', () => {
    expect(formatTimeToDrain(3_600_000)).toBe('1 h 0 min');
    expect(formatTimeToDrain(5_400_000)).toBe('1 h 30 min');
  });

  it('shows a dash when the time cannot be computed', () => {
    expect(formatTimeToDrain(null)).toBe('—');
  });
});

describe('formatPercent', () => {
  it('formats a ratio as a percentage text', () => {
    expect(formatPercent(0.85)).toBe('85%');
  });

  it('shows a dash while there is no occupancy', () => {
    expect(formatPercent(null)).toBe('—');
  });
});

describe('queue list sizing', () => {
  it('gives every queue one fixed-height row', () => {
    expect(queueListHeightPx(9)).toBe(9 * QUEUE_LIST_ROW_HEIGHT_PX);
    expect(queueListHeightPx(2)).toBe(2 * QUEUE_LIST_ROW_HEIGHT_PX);
  });

  it('shows exactly five rows before scrolling', () => {
    expect(QUEUE_LIST_VISIBLE_HEIGHT_PX).toBe(5 * QUEUE_LIST_ROW_HEIGHT_PX);
  });
});

describe('stateDotClass', () => {
  it('colours the state dot green, amber or red by load state', () => {
    expect(stateDotClass('RELAXED')).toBe('bg-green-500');
    expect(stateDotClass('BUSY')).toBe('bg-amber-500');
    expect(stateDotClass('SATURATED')).toBe('bg-red-500');
  });

  it('colours a queue without workers red, as the most urgent condition', () => {
    expect(stateDotClass('NO_WORKERS')).toBe('bg-red-500');
  });
});

function row(overrides: Partial<QueueLoad>): QueueLoad {
  return {
    queueName: 'q',
    measuredAt: null,
    occupancy: 0.5,
    state: 'RELAXED',
    pending: 0,
    isPendingGrowing: false,
    timeToDrainMs: null,
    slots: 1,
    hasPossibleRetentionLoss: false,
    ...overrides,
  };
}

function names(queues: QueueLoad[]): string[] {
  return queues.map((queue) => queue.queueName);
}

describe('sortQueuesByLoad', () => {
  it('orders by occupancy descending', () => {
    const sorted = sortQueuesByLoad([
      row({ queueName: 'low', occupancy: 0.2 }),
      row({ queueName: 'high', occupancy: 0.9 }),
      row({ queueName: 'mid', occupancy: 0.5 }),
    ]);

    expect(names(sorted)).toEqual(['high', 'mid', 'low']);
  });

  it('puts queues without workers first, whatever their occupancy', () => {
    const sorted = sortQueuesByLoad([
      row({ queueName: 'busy', occupancy: 1, state: 'SATURATED' }),
      row({ queueName: 'none', occupancy: null, state: 'NO_WORKERS' }),
      row({ queueName: 'stale', occupancy: 0.3, state: 'NO_WORKERS' }),
    ]);

    expect(names(sorted)).toEqual(['stale', 'none', 'busy']);
  });

  it('breaks an occupancy tie with the larger pending first', () => {
    const sorted = sortQueuesByLoad([
      row({ queueName: 'few', occupancy: 0.8, pending: 1 }),
      row({ queueName: 'many', occupancy: 0.8, pending: 50 }),
    ]);

    expect(names(sorted)).toEqual(['many', 'few']);
  });

  it('breaks a full tie with the queue name ascending', () => {
    const sorted = sortQueuesByLoad([
      row({ queueName: 'b', occupancy: 0.8, pending: 5 }),
      row({ queueName: 'a', occupancy: 0.8, pending: 5 }),
    ]);

    expect(names(sorted)).toEqual(['a', 'b']);
  });

  it('puts queues without data last and does not mutate the input', () => {
    const input = [
      row({ queueName: 'nodata', occupancy: null, state: null }),
      row({ queueName: 'low', occupancy: 0.1 }),
    ];

    expect(names(sortQueuesByLoad(input))).toEqual(['low', 'nodata']);
    expect(names(input)).toEqual(['nodata', 'low']);
  });
});
