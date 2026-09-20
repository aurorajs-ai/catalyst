import { TimestampTypeHandler } from './timestamp.type-handler.js';

/**
 * The column behind this type is `bigint(col, { mode: 'number' })`. Drizzle
 * declares no `mapToDriverValue` for it, so the value reaches node-postgres
 * untouched and travels as a BOUND PARAMETER, whose text form Postgres parses
 * with `scanint8` — measured on 2026-09-17 against Postgres 14:
 *
 * - `'2026-08-01T00:00:00.000Z'` → `invalid input syntax for type bigint`
 * - `'1.5'` → `invalid input syntax for type bigint` (`scanint8` rejects it;
 *   the rounding to `2` that an inline `1.5::int8` literal performs never
 *   happens on this path, because a bound parameter is never an inline literal)
 * - `1e21` → the driver writes `'1e+21'` → `invalid input syntax for type bigint`
 * - `9.3e18` → `value "9300000000000000000" is out of range for type bigint`
 * - `9007199254740991` (`Number.MAX_SAFE_INTEGER`) → stored exactly
 *
 * So the shapes this column stores are exactly the safe integers: every one of
 * them fits in `bigint`, and above that ceiling JavaScript itself can no longer
 * represent the epoch exactly. Each test below pins one rejected shape, so
 * neither the string branch this handler once inherited from `dateTime` nor an
 * out-of-range magnitude can come back unnoticed.
 *
 * The two rejection messages are pinned separately on purpose: a magnitude IS a
 * number, so answering it with "got number" would name the wrong reason and
 * leave the caller nothing to correct. The `±` bound is pinned on BOTH edges,
 * so a guard that narrowed to the positive side alone would fail here instead
 * of leaving the message promising a symmetry the code no longer keeps.
 */
describe('TimestampTypeHandler', () => {
  describe('validate', () => {
    it('accepts an integer epoch — the only shape a bigint column stores intact', () => {
      expect(() => TimestampTypeHandler.validate!(1_775_000_000_000)).not.toThrow();
    });

    it('accepts a negative epoch: an instant before 1970 is still an integer', () => {
      expect(() => TimestampTypeHandler.validate!(-1_000)).not.toThrow();
    });

    it('accepts Number.MAX_SAFE_INTEGER, which Postgres stores exactly', () => {
      expect(() => TimestampTypeHandler.validate!(Number.MAX_SAFE_INTEGER)).not.toThrow();
    });

    it('accepts the negative edge, which the ± in the message promises', () => {
      expect(() => TimestampTypeHandler.validate!(-Number.MAX_SAFE_INTEGER)).not.toThrow();
    });

    it('rejects the value one step below the negative edge', () => {
      expect(() => TimestampTypeHandler.validate!(-Number.MAX_SAFE_INTEGER - 1)).toThrow(
        'expected an integer epoch within ±9007199254740991, got -9007199254740992',
      );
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

    it('rejects a non-integer number, which the column cannot parse at all', () => {
      expect(() => TimestampTypeHandler.validate!(1.5)).toThrow(
        'expected an integer epoch within ±9007199254740991, got 1.5',
      );
    });

    it('rejects an integer past the safe ceiling, which no longer names a single instant', () => {
      expect(() => TimestampTypeHandler.validate!(Number.MAX_SAFE_INTEGER + 1)).toThrow(
        'expected an integer epoch within ±9007199254740991, got 9007199254740992',
      );
    });

    it('rejects a magnitude beyond the range of a bigint column', () => {
      expect(() => TimestampTypeHandler.validate!(9.3e18)).toThrow(
        'expected an integer epoch within ±9007199254740991, got 9300000000000000000',
      );
    });

    it('rejects a magnitude the driver would write in exponent notation', () => {
      expect(() => TimestampTypeHandler.validate!(1e21)).toThrow(
        'expected an integer epoch within ±9007199254740991, got 1e+21',
      );
    });

    it('rejects NaN and Infinity', () => {
      expect(() => TimestampTypeHandler.validate!(Number.NaN)).toThrow(
        'expected an integer epoch within ±9007199254740991, got NaN',
      );
      expect(() => TimestampTypeHandler.validate!(Number.POSITIVE_INFINITY)).toThrow(
        'expected an integer epoch within ±9007199254740991, got Infinity',
      );
    });

    it('names the field in the error when the pipeline supplies it', () => {
      expect(() => TimestampTypeHandler.validate!('nope', { fieldName: 'startedAt' })).toThrow(
        'startedAt: expected integer epoch, got string',
      );
      expect(() => TimestampTypeHandler.validate!(1.5, { fieldName: 'startedAt' })).toThrow(
        'startedAt: expected an integer epoch within ±9007199254740991',
      );
    });

    it('passes null and undefined through when nullable', () => {
      expect(() => TimestampTypeHandler.validate!(null, { nullable: true })).not.toThrow();
      expect(() => TimestampTypeHandler.validate!(undefined, { nullable: true })).not.toThrow();
    });

    it('rejects null when the property is not nullable, like every other numeric handler', () => {
      expect(() => TimestampTypeHandler.validate!(null)).toThrow(
        'expected integer epoch, got object',
      );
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
