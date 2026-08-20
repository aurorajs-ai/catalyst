import { toWireDate, toWireDateTime } from './to-wire-date';

describe('toWireDate', () => {
  it('passes an already canonical date through', () => {
    expect(toWireDate('2026-08-01')).toBe('2026-08-01');
  });

  // The shape the server actually serves for a `type: date`: a Postgres
  // timestamptz rendered as text. Round-tripping it unchanged is what made an
  // untouched field fail validation on save.
  it('reduces a Postgres timestamptz text to the bare UTC day', () => {
    expect(toWireDate('2026-08-01 00:00:00+00')).toBe('2026-08-01');
  });

  it('reduces a full ISO timestamp to the bare UTC day', () => {
    expect(toWireDate('2026-08-01T14:23:45.000Z')).toBe('2026-08-01');
  });

  it('maps absent values to null', () => {
    expect(toWireDate(null)).toBeNull();
    expect(toWireDate(undefined)).toBeNull();
    expect(toWireDate('')).toBeNull();
  });

  // Passing garbage through lets the server reject it with a precise message.
  // Nulling it would silently discard data the row actually holds.
  it('passes an unparseable value through untouched', () => {
    expect(toWireDate('not-a-date')).toBe('not-a-date');
  });

  it('passes a calendar-invalid date through untouched', () => {
    expect(toWireDate('2026-02-30')).toBe('2026-02-30');
  });
});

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
