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

  describe('format', () => {
    it('returns the value unchanged when no timezone is given', () => {
      expect(DateTimeTypeHandler.format!('2026-06-16T10:30:00.000Z')).toBe(
        '2026-06-16T10:30:00.000Z',
      );
    });

    it('applies the timezone when provided', () => {
      const out = DateTimeTypeHandler.format!('2026-06-16T10:30:00.000Z', {
        timezone: 'America/New_York',
      });
      expect(typeof out).toBe('string');
      expect(out).not.toBe('2026-06-16T10:30:00.000Z');
    });

    it('returns null untouched', () => {
      expect(DateTimeTypeHandler.format!(null, { timezone: 'UTC' })).toBeNull();
    });
  });
});
