import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

/**
 * Handler for the `timestamp` Aurora type: a numeric Unix epoch, which carries
 * no timezone by construction.
 *
 * **The handler only lets through what its column can store.** The generator
 * emits `bigint(col, { mode: 'number' })` for this type, Drizzle declares no
 * `mapToDriverValue` for that column, and node-postgres sends the value as a
 * bound parameter whose text form Postgres parses with `scanint8` — measured
 * on 2026-09-17 against Postgres 14: an ISO string and `1.5` both answer
 * `invalid input syntax for type bigint`, `9.3e18` answers `out of range`, and
 * `1e21` reaches the server as `'1e+21'` and is rejected as syntax. (The
 * rounding an inline `1.5::int8` literal performs is a different path: a bound
 * parameter is never an inline literal.)
 *
 * `Number.isSafeInteger` is therefore the gate, not `Number.isInteger`: every
 * safe integer fits in `bigint`, and above that ceiling JavaScript can no
 * longer tell two epochs apart, so the value no longer names a single instant.
 *
 * A numeric string is rejected too, although Postgres would cast it: the
 * canonical shape of this type is a `number`, and one accepted spelling is
 * cheaper to reason about than two.
 *
 * **The server applies no timezone to a date field.** This handler declares
 * neither `format()` nor `sanitize()`. Both were copies of the `dateTime`
 * handler's, built around a `string | Date` branch this type never reaches.
 * They are gone so they cannot rewrite a payload that `validate` has already
 * rejected — `sanitizeRecord` collects the error in its sink and calls
 * `sanitize` anyway.
 */
export const TimestampTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    const fieldName = options?.fieldName ?? 'Field';

    // Two messages, because a rejected magnitude IS a number: answering it with
    // the type name would state the wrong reason and leave the caller with
    // nothing to correct. The second message names both halves of the
    // constraint, since `1.5` and `9.3e18` fail different halves of it.
    if (typeof value !== 'number') {
      throw new Error(`${fieldName}: expected integer epoch, got ${typeof value}`);
    }

    if (!Number.isSafeInteger(value)) {
      throw new Error(
        `${fieldName}: expected an integer epoch within ±${Number.MAX_SAFE_INTEGER}, got ${value}`,
      );
    }
  },
};
