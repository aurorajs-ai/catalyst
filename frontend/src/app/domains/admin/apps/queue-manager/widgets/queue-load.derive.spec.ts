import {
  formatPercent,
  formatTimeToDrain,
  QUEUE_LIST_ROW_HEIGHT_PX,
  QUEUE_LIST_VISIBLE_HEIGHT_PX,
  queueListHeightPx,
  toPercent,
} from './queue-load.derive';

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

  it('shows exactly three rows before scrolling', () => {
    expect(QUEUE_LIST_VISIBLE_HEIGHT_PX).toBe(3 * QUEUE_LIST_ROW_HEIGHT_PX);
  });
});
