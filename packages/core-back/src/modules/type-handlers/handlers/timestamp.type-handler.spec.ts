import { TimestampTypeHandler } from './timestamp.type-handler';

/**
 * The column behind this type is `bigint(col, { mode: 'number' })`, and Drizzle
 * hands the driver whatever it is given — measured on 2026-09-17 with
 * `db.insert(t).values({ ts }).toSQL()`: an ISO string stays a string, a numeric
 * string stays a string, a `Date` stays a `Date`. Postgres then decides:
 * `'2026-08-01T00:00:00.000Z'` → `ERROR: invalid input syntax for type bigint`,
 * `'1785542400000'` → stored, `1.5` → SILENTLY rounded to `2`.
 *
 * So the only shape this column stores without an error and without losing data
 * is an integer. Every test below pins one non-integer shape to a validation
 * error, so the string branch this handler once inherited from `dateTime`
 * cannot come back unnoticed.
 */
describe('TimestampTypeHandler', () => {
  describe('validate', () => {
    it('accepts an integer epoch — the only shape a bigint column stores intact', () => {
      expect(() => TimestampTypeHandler.validate!(1_775_000_000_000)).not.toThrow();
    });

    it('accepts a negative epoch: an instant before 1970 is still an integer', () => {
      expect(() => TimestampTypeHandler.validate!(-1_000)).not.toThrow();
    });

    it('rejects an ISO string, which Postgres answers with invalid input syntax for type bigint', () => {
      expect(() => TimestampTypeHandler.validate!('2026-08-01T00:00:00Z')).toThrow(
        'expected integer epoch, got string',
      );
    });

    it('rejects a numeric string, although Postgres would cast it: the canonical shape is a number', () => {
      expect(() => TimestampTypeHandler.validate!('1785542400000')).toThrow(
        'expected integer epoch, got string',
      );
    });

    it('rejects a Date, which reaches the driver as an object and never as an epoch', () => {
      expect(() => TimestampTypeHandler.validate!(new Date('2026-08-01T00:00:00Z'))).toThrow(
        'expected integer epoch, got object',
      );
    });

    it('rejects a non-integer number, which the column rounds without telling anybody', () => {
      expect(() => TimestampTypeHandler.validate!(1.5)).toThrow(
        'expected integer epoch, got number',
      );
    });

    it('rejects NaN and Infinity', () => {
      expect(() => TimestampTypeHandler.validate!(Number.NaN)).toThrow('expected integer epoch');
      expect(() => TimestampTypeHandler.validate!(Number.POSITIVE_INFINITY)).toThrow(
        'expected integer epoch',
      );
    });

    it('names the field in the error when the pipeline supplies it', () => {
      expect(() => TimestampTypeHandler.validate!('nope', { fieldName: 'startedAt' })).toThrow(
        'startedAt: expected integer epoch, got string',
      );
    });

    it('passes null and undefined through when nullable', () => {
      expect(() => TimestampTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => TimestampTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });

    it('rejects null when the property is not nullable, like every other numeric handler', () => {
      expect(() => TimestampTypeHandler.validate!(null)).toThrow('expected integer epoch');
    });
  });

  /**
   * `sanitizeRecord` collects a validation error in its sink and STILL calls
   * `sanitize` on the rejected value, so a surviving string branch would keep
   * rewriting the payload behind a failed validation. The handler declares no
   * `sanitize` at all — same as `bigint`, `int` and `float`, whose values also
   * need no normalization.
   */
  describe('sanitize', () => {
    it('declares no sanitize(): an integer epoch needs no normalization', () => {
      expect(TimestampTypeHandler.sanitize).toBeUndefined();
    });
  });

  /**
   * The server never adds or subtracts a timezone on a date field. The retired
   * `format()` was a copy of the `dateTime` one — `toLocaleString('en-US')` —
   * and is removed so it cannot wake up if a caller ever passes a string.
   */
  describe('format', () => {
    it('declares no format(): the server applies no timezone to a timestamp', () => {
      expect(TimestampTypeHandler.format).toBeUndefined();
    });
  });
});
