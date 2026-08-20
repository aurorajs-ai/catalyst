import { DateTimeTypeHandler } from './datetime.type-handler';

describe('DateTimeTypeHandler', () => {
  describe('validate', () => {
    it('accepts a valid ISO datetime string', () => {
      expect(() => DateTimeTypeHandler.validate!('2026-06-16T10:30:00.000Z')).not.toThrow();
    });

    it('throws on a non-parseable string', () => {
      expect(() => DateTimeTypeHandler.validate!('not-a-date')).toThrow(/not a valid dateTime/);
    });

    it('passes null/undefined through when nullable', () => {
      expect(() => DateTimeTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => DateTimeTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });
  });

  describe('sanitize', () => {
    it('normalizes a parseable datetime string to a full UTC ISO string', () => {
      expect(DateTimeTypeHandler.sanitize!('2026-06-16T10:30:00Z')).toBe('2026-06-16T10:30:00.000Z');
    });

    it('normalizes a Date instance to a UTC ISO string', () => {
      const d = new Date(Date.UTC(2026, 5, 16, 10, 30, 0));
      expect(DateTimeTypeHandler.sanitize!(d)).toBe('2026-06-16T10:30:00.000Z');
    });

    it('returns null/undefined untouched', () => {
      expect(DateTimeTypeHandler.sanitize!(null)).toBeNull();
      expect(DateTimeTypeHandler.sanitize!(undefined)).toBeUndefined();
    });

    it('returns a non-parseable string untouched', () => {
      expect(DateTimeTypeHandler.sanitize!('garbage')).toBe('garbage');
    });
  });

  /**
   * The server never adds or subtracts a timezone on a date field. The value
   * is stored in UTC and handed to the consumer exactly as stored; converting
   * it for display is the consumer's job.
   *
   * The retired `format()` returned `toLocaleString('en-US', { timeZone })` — a
   * localized presentation string, not a corrected instant. Because `sanitize()`
   * reversed it with `new Date()`, which interprets a zone-less string in the
   * SERVER's timezone, a value read and re-saved unchanged drifted by the
   * server's own offset: 0h on a Madrid server, +2h on a UTC one, +6h from
   * New York. Removing `format()` is what closes that.
   */
  describe('format', () => {
    it('declares no format(): the server applies no timezone to a dateTime', () => {
      expect(DateTimeTypeHandler.format).toBeUndefined();
    });
  });
});
