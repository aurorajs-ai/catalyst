import { describe, expect, it } from 'vitest';
import { reportDateRange } from './report-date-range';

// Frontend specs carry no @types/node — Vitest itself runs under Node, where
// `process.env.TZ` genuinely exists at runtime, so a minimal local shape avoids
// a full node types dependency just for this one test's TZ pin/restore.
declare const process: { env: Record<string, string | undefined> };

describe('reportDateRange', () => {
  it('returns null when the "from" day is missing', () => {
    expect(reportDateRange('', '2026-09-07')).toBeNull();
  });

  it('returns null when the "to" day is missing', () => {
    expect(reportDateRange('2026-09-01', '')).toBeNull();
  });

  it('returns null when both days are missing', () => {
    expect(reportDateRange('', '')).toBeNull();
  });

  it('"from" is the local start of the picked "from" day', () => {
    const result = reportDateRange('2026-09-01', '2026-09-07');
    expect(result?.from).toBe(new Date(2026, 8, 1).toISOString());
  });

  it('"to" is the local start of the day AFTER the picked "to" day', () => {
    const result = reportDateRange('2026-09-01', '2026-09-07');
    expect(result?.to).toBe(new Date(2026, 8, 8).toISOString());
  });

  it('handles month rollover for "to"', () => {
    const result = reportDateRange('2026-09-25', '2026-09-30');
    expect(result?.to).toBe(new Date(2026, 9, 1).toISOString());
  });

  it('handles year rollover for "to"', () => {
    const result = reportDateRange('2026-12-28', '2026-12-31');
    expect(result?.to).toBe(new Date(2027, 0, 1).toISOString());
  });

  it('a single-day range: "to" is the start of the NEXT day, not the same day', () => {
    const result = reportDateRange('2026-09-01', '2026-09-01');
    expect(result?.from).toBe(new Date(2026, 8, 1).toISOString());
    expect(result?.to).toBe(new Date(2026, 8, 2).toISOString());
  });

  // Fixed-zone case (design D4 / spec, F5 gate finding — asserts UNCONDITIONALLY):
  // Node respects a runtime `process.env.TZ` mutation for `Date` objects created
  // AFTER the assignment (verified directly: switching TZ mid-process changes
  // `new Date(y, m, d).toISOString()` on the next call). Pins UTC+2 (DST) regardless
  // of the machine's own zone — no `if` that silently skips on a non-Madrid runner.
  it('produces the documented UTC instants for a Europe/Madrid picker (UTC+2 in September)', () => {
    const originalTz = process.env['TZ'];
    process.env['TZ'] = 'Europe/Madrid';
    try {
      const result = reportDateRange('2026-09-01', '2026-09-07');
      expect(result?.from).toBe('2026-08-31T22:00:00.000Z');
      expect(result?.to).toBe('2026-09-07T22:00:00.000Z');
    } finally {
      // Restore — other tests in this file/worker rely on the machine's own TZ.
      if (originalTz === undefined) delete process.env['TZ'];
      else process.env['TZ'] = originalTz;
    }
  });
});
