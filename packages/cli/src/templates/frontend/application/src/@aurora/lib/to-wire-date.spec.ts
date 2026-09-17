import { toWireDateTime } from './to-wire-date';

describe('toWireDateTime', () => {
  it('passes an already canonical UTC ISO timestamp through', () => {
    expect(toWireDateTime('2026-08-01T14:23:45.000Z')).toBe('2026-08-01T14:23:45.000Z');
  });

  it('normalizes a Postgres timestamptz text to a UTC ISO timestamp', () => {
    expect(toWireDateTime('2026-08-01 14:23:45+00')).toBe('2026-08-01T14:23:45.000Z');
  });

  // The instant must survive: an offset-bearing value is converted, not truncated.
  it('preserves the instant when the value carries a non-zero offset', () => {
    expect(toWireDateTime('2026-08-01T16:23:45+02:00')).toBe('2026-08-01T14:23:45.000Z');
  });

  it('widens a bare date to UTC midnight', () => {
    expect(toWireDateTime('2026-08-01')).toBe('2026-08-01T00:00:00.000Z');
  });

  it('maps absent values to null', () => {
    expect(toWireDateTime(null)).toBeNull();
    expect(toWireDateTime(undefined)).toBeNull();
    expect(toWireDateTime('')).toBeNull();
  });

  it('passes an unparseable value through untouched', () => {
    expect(toWireDateTime('not-a-date')).toBe('not-a-date');
  });
});
