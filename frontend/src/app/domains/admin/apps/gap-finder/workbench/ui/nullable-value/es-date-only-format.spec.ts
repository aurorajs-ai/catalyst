/**
 * TDD spec for `formatEsDateOnly` — TZ-stable `dd/mm` formatting for a date-only (`YYYY-MM-DD`)
 * field, e.g. FX `rateDate` (freshness of the RATE, never a real instant — see
 * `fx-freshness-card.component.ts`). Must NEVER round-trip through `new Date()`'s local-time
 * getters: parsing a bare date as UTC midnight and then reading it back with local getters
 * day-shifts in negative-UTC-offset zones, fabricating a date that was never in the source data.
 */
import '@angular/compiler';
import { formatEsDateOnly } from './es-date-only-format';

describe('formatEsDateOnly', () => {
  it('formats a YYYY-MM-DD date-only string as dd/MM, regardless of the runtime TZ', () => {
    expect(formatEsDateOnly('2026-07-12')).toBe('12/07');
  });

  it('is stable across the whole UTC offset range (no round-trip through Date local getters)', () => {
    // A `new Date('2026-07-12')` round-trip would render 11/07 in any negative-UTC-offset zone —
    // this pure string-parse never depends on `process.env.TZ` at all.
    expect(formatEsDateOnly('2026-01-01')).toBe('01/01');
    expect(formatEsDateOnly('2026-12-31')).toBe('31/12');
  });

  it('returns null when the input is null (never a fabricated date)', () => {
    expect(formatEsDateOnly(null)).toBeNull();
  });

  it('returns null (never throws) for a malformed date-only string', () => {
    expect(() => formatEsDateOnly('not-a-date')).not.toThrow();
    expect(formatEsDateOnly('not-a-date')).toBeNull();
  });
});
