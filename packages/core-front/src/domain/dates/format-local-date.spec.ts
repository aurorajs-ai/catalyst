import { formatLocalDate } from './format-local-date';

/** Local components diverge from UTC by construction — see `local-time.spec.ts`. */
function dateWithDivergentUtcDay(): Date {
  return {
    getFullYear: () => 2026,
    getMonth: () => 7,
    getDate: () => 18,
    getUTCFullYear: () => 2025,
    getUTCMonth: () => 0,
    getUTCDate: () => 19,
  } as unknown as Date;
}

describe('formatLocalDate', () => {
  it('renders the local calendar day as DD-MM-YYYY', () => {
    expect(formatLocalDate(new Date(2026, 7, 18, 14, 0, 0))).toBe('18-08-2026');
  });

  it('zero-pads single-digit day and month', () => {
    expect(formatLocalDate(new Date(2026, 0, 4, 14, 0, 0))).toBe('04-01-2026');
  });

  // A UTC-getters implementation would render '19-01-2025' here.
  it('reads local components, never UTC ones', () => {
    expect(formatLocalDate(dateWithDivergentUtcDay())).toBe('18-08-2026');
  });
});
