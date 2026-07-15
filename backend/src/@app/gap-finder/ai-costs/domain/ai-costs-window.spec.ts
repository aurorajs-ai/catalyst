import { AI_COSTS_MONTHS_WINDOW, buildMonthWindow, monthStartIso, rowsInMonth, shiftMonths } from './ai-costs-window';

describe('monthStartIso', () => {
  it('returns the UTC month-start ISO instant for a given date, matching BudgetCheckService.computeMonthToDate boundaries', () => {
    expect(monthStartIso(new Date('2026-07-15T12:34:56.000Z'))).toBe('2026-07-01T00:00:00.000Z');
    expect(monthStartIso(new Date('2026-01-31T23:59:59.999Z'))).toBe('2026-01-01T00:00:00.000Z');
  });
});

describe('shiftMonths', () => {
  it('shifts a month-start ISO instant forward/backward, rolling over year boundaries', () => {
    expect(shiftMonths('2026-07-01T00:00:00.000Z', -1)).toBe('2026-06-01T00:00:00.000Z');
    expect(shiftMonths('2026-01-01T00:00:00.000Z', -1)).toBe('2025-12-01T00:00:00.000Z');
    expect(shiftMonths('2026-07-01T00:00:00.000Z', 1)).toBe('2026-08-01T00:00:00.000Z');
  });
});

describe('buildMonthWindow', () => {
  it('returns AI_COSTS_MONTHS_WINDOW (6) ascending month-starts, ending at the CURRENT month', () => {
    const now = new Date('2026-07-15T12:00:00.000Z');
    const months = buildMonthWindow(now, AI_COSTS_MONTHS_WINDOW);

    expect(months).toEqual([
      '2026-02-01T00:00:00.000Z',
      '2026-03-01T00:00:00.000Z',
      '2026-04-01T00:00:00.000Z',
      '2026-05-01T00:00:00.000Z',
      '2026-06-01T00:00:00.000Z',
      '2026-07-01T00:00:00.000Z',
    ]);
  });

  it('honors an arbitrary monthsWindow (not hardcoded to 6)', () => {
    const now = new Date('2026-03-10T00:00:00.000Z');
    expect(buildMonthWindow(now, 2)).toEqual([
      '2026-02-01T00:00:00.000Z',
      '2026-03-01T00:00:00.000Z',
    ]);
  });
});

describe('rowsInMonth', () => {
  it('keeps ONLY rows whose calledAt falls within [monthStart, nextMonthStart) — the SAME half-open boundary as BudgetCheckService', () => {
    const rows = [
      { calledAt: '2026-06-30T23:59:59.999Z', id: 'before' },
      { calledAt: '2026-07-01T00:00:00.000Z', id: 'first-instant' },
      { calledAt: '2026-07-15T12:00:00.000Z', id: 'mid-month' },
      { calledAt: '2026-07-31T23:59:59.999Z', id: 'last-instant' },
      { calledAt: '2026-08-01T00:00:00.000Z', id: 'after' },
    ];

    const result = rowsInMonth(rows, '2026-07-01T00:00:00.000Z');

    expect(result.map((r) => r.id)).toEqual(['first-instant', 'mid-month', 'last-instant']);
  });

  it('an empty input yields an empty output, never fabricated rows', () => {
    expect(rowsInMonth([], '2026-07-01T00:00:00.000Z')).toEqual([]);
  });
});
