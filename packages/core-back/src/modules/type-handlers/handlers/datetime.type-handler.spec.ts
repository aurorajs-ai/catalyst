import { DateTimeTypeHandler } from './datetime.type-handler.js';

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

    it('rejects a space-separated datetime with no timezone designator, naming the accepted forms', () => {
      expect(() => DateTimeTypeHandler.validate!('2026-09-17 18:33:17')).toThrow(
        /timezone designator.*(Z|offset|\+02:00|date-only)/is,
      );
    });

    it('rejects an ISO-separated datetime with no timezone designator', () => {
      expect(() => DateTimeTypeHandler.validate!('2026-09-17T18:33:17')).toThrow(
        /timezone designator/i,
      );
    });

    it('rejects an ISO-separated datetime with fractional seconds and no timezone designator', () => {
      expect(() => DateTimeTypeHandler.validate!('2026-09-17T18:33:17.000')).toThrow(
        /timezone designator/i,
      );
    });

    it('accepts a datetime with a Z designator', () => {
      expect(() => DateTimeTypeHandler.validate!('2026-09-17T18:33:17Z')).not.toThrow();
    });

    it('accepts a space-separated datetime with a numeric offset (Postgres timestamp round-trip)', () => {
      expect(() => DateTimeTypeHandler.validate!('2026-08-30 22:00:00+00')).not.toThrow();
    });

    it('accepts a datetime with a colon-separated numeric offset', () => {
      expect(() => DateTimeTypeHandler.validate!('2026-09-17T18:33:17+02:00')).not.toThrow();
    });

    it('accepts a datetime with a compact numeric offset', () => {
      expect(() => DateTimeTypeHandler.validate!('2026-09-17T18:33:17-0530')).not.toThrow();
    });

    it('accepts a date-only string with no time component', () => {
      expect(() => DateTimeTypeHandler.validate!('2026-09-17')).not.toThrow();
    });
  });

  describe('sanitize', () => {
    it('normalizes a parseable datetime string to a full UTC ISO string', () => {
      expect(DateTimeTypeHandler.sanitize!('2026-06-16T10:30:00Z')).toBe(
        '2026-06-16T10:30:00.000Z',
      );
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

    // No process-timezone pin needed: the old buggy code always ran the value
    // through `new Date(...).toISOString()`, so it never returned the input
    // string unchanged on ANY zone, UTC included — this assertion alone
    // catches the regression everywhere.
    it('returns a datetime with no timezone designator untouched (the same shape validate() rejects)', () => {
      expect(DateTimeTypeHandler.sanitize!('2026-09-17 18:33:17')).toBe('2026-09-17 18:33:17');
    });

    it('normalizes a Z-designated datetime to the matching UTC instant', () => {
      expect(DateTimeTypeHandler.sanitize!('2026-09-17T18:33:17Z')).toBe(
        '2026-09-17T18:33:17.000Z',
      );
    });

    it('normalizes a Postgres-style space+offset datetime to the matching UTC instant', () => {
      expect(DateTimeTypeHandler.sanitize!('2026-08-30 22:00:00+00')).toBe(
        '2026-08-30T22:00:00.000Z',
      );
    });

    it('normalizes a +02:00-offset datetime to the matching UTC instant', () => {
      expect(DateTimeTypeHandler.sanitize!('2026-09-17T18:33:17+02:00')).toBe(
        '2026-09-17T16:33:17.000Z',
      );
    });

    it('returns an Invalid Date instance untouched', () => {
      const invalid = new Date('garbage');
      expect(DateTimeTypeHandler.sanitize!(invalid)).toBe(invalid);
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
