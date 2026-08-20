import { formatIsoDate } from './format-iso-date';

describe('formatIsoDate', () => {
  // ─── Date-only values (Aurora `type: date` → bare 'YYYY-MM-DD') ───────────

  it('should render a date-only value as DD-MM-YYYY', () => {
    expect(formatIsoDate('2026-08-18')).toBe('18-08-2026');
  });

  // ─── Timestamp values (Aurora `type: dateTime` → full ISO) ────────────────

  it('should drop the time by default, even for a full timestamp', () => {
    expect(formatIsoDate('2026-08-18T14:23:45Z')).toBe('18-08-2026');
  });

  it('should append UTC HH:mm when withTime is set', () => {
    expect(formatIsoDate('2026-08-18T14:23:45Z', { withTime: true })).toBe('18-08-2026 14:23');
  });

  // A value carrying its own offset must be normalised to UTC, not echoed.
  it('should convert an offset-bearing timestamp to the UTC instant', () => {
    expect(formatIsoDate('2026-08-18T14:23:00+05:00', { withTime: true })).toBe('18-08-2026 09:23');
  });

  it('should render 00:00 when withTime is set on a date-only value', () => {
    expect(formatIsoDate('2026-08-18', { withTime: true })).toBe('18-08-2026 00:00');
  });

  // ─── Absent values ───────────────────────────────────────────────────────

  it('should render an empty string for null', () => {
    expect(formatIsoDate(null)).toBe('');
  });

  it('should render an empty string for undefined', () => {
    expect(formatIsoDate(undefined)).toBe('');
  });

  it('should render an empty string for an empty string', () => {
    expect(formatIsoDate('')).toBe('');
  });

  // ─── Unparseable values ──────────────────────────────────────────────────

  // Returning '' would HIDE data in a table cell. Echoing the raw value keeps a
  // malformed row visible so the problem is diagnosable instead of invisible.
  it('should echo an unparseable value instead of blanking the cell', () => {
    expect(formatIsoDate('not-a-date')).toBe('not-a-date');
  });

  // `new Date('2026-02-30')` does not fail — it rolls over to March 2. Echoing
  // a value the calendar rejects beats rendering a different, plausible date
  // the row never held.
  it('should echo a calendar-invalid date instead of rolling it over', () => {
    expect(formatIsoDate('2026-02-30')).toBe('2026-02-30');
  });

  it('should echo a month-out-of-range date instead of rolling it over', () => {
    expect(formatIsoDate('2026-13-01')).toBe('2026-13-01');
  });
});
