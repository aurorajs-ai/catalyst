import { formatIsoDate } from './format-iso-date';

describe('formatIsoDate', () => {
  // ─── Date-only values (Aurora `type: date` → bare 'YYYY-MM-DD') ───────────

  it('should render a date-only value as DD-MM-YYYY', () => {
    expect(formatIsoDate('2026-08-18')).toBe('18-08-2026');
  });

  // ─── Timestamp values (Aurora `type: dateTime` → full ISO) ────────────────

  // A `type: date` value never shows a time: it has no instant. Rendering an
  // instant in the local frame is `formatIsoDateTime`'s job.
  it('should always drop the time, even for a full timestamp', () => {
    expect(formatIsoDate('2026-08-18T14:23:45Z')).toBe('18-08-2026');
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
