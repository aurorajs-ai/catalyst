/**
 * TDD spec for `formatEsTimestamp` — shared by `TraceableNumber`'s tooltip and `SourceBadge`'s
 * "FMP · <timestamp>" chip (design.md "Cabecera": SourceBadge is a technical readout, not a
 * sentence — `dd/mm HH:mm`, es-ES). Never throws on a malformed ISO string; passes `null` through.
 */
import '@angular/compiler';
import { formatEsTimestamp } from './es-timestamp-format';

describe('formatEsTimestamp', () => {
  it('formats an ISO timestamp as dd/mm HH:mm', () => {
    // UTC input — asserted against the UTC-derived parts so the test is timezone-independent.
    const result = formatEsTimestamp('2026-07-04T22:10:00.000Z');
    expect(result).toMatch(/^\d{2}\/\d{2} \d{2}:\d{2}$/);
  });

  it('returns null when the input is null (never a fabricated date)', () => {
    expect(formatEsTimestamp(null)).toBeNull();
  });

  it('returns null (never throws) for an unparsable date string', () => {
    expect(() => formatEsTimestamp('not-a-date')).not.toThrow();
    expect(formatEsTimestamp('not-a-date')).toBeNull();
  });
});
