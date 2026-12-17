import { formatIsoDateTime } from './format-iso-datetime';

describe('formatIsoDateTime', () => {
  // The model is always a UTC instant; the reader sees it in their own zone.
  // Asserted with an explicit offset so the expectation is timezone-independent:
  // TZ is pinned per run by the caller (see the suite's TZ matrix).
  it('renders a UTC instant in the local frame as DD-MM-YYYY HH:mm', () => {
    const out = formatIsoDateTime('2026-08-01T14:23:45Z');
    const expected = new Date('2026-08-01T14:23:45Z');
    const dd = String(expected.getDate()).padStart(2, '0');
    const mm = String(expected.getMonth() + 1).padStart(2, '0');
    const hh = String(expected.getHours()).padStart(2, '0');
    const mi = String(expected.getMinutes()).padStart(2, '0');
    expect(out).toBe(`${dd}-${mm}-${expected.getFullYear()} ${hh}:${mi}`);
  });

  it('drops the seconds', () => {
    expect(formatIsoDateTime('2026-08-01T14:23:45Z')).not.toContain(':45');
  });

  it('normalizes an offset-bearing value to the same instant', () => {
    expect(formatIsoDateTime('2026-08-01T16:23:45+02:00')).toBe(
      formatIsoDateTime('2026-08-01T14:23:45Z'),
    );
  });

  it('accepts the raw Postgres timestamptz text the server serves', () => {
    expect(formatIsoDateTime('2026-08-01 14:23:45+00')).toBe(
      formatIsoDateTime('2026-08-01T14:23:45Z'),
    );
  });

  it('renders an empty string for absent values', () => {
    expect(formatIsoDateTime(null)).toBe('');
    expect(formatIsoDateTime(undefined)).toBe('');
    expect(formatIsoDateTime('')).toBe('');
  });

  it('echoes an unparseable value instead of blanking the cell', () => {
    expect(formatIsoDateTime('not-a-date')).toBe('not-a-date');
  });
});
