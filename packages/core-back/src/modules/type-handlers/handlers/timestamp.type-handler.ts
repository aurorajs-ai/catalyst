import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types';

/**
 * Handler for the `timestamp` Aurora type: a numeric Unix epoch, which carries
 * no timezone by construction.
 *
 * **The handler only lets through what its column can store.** The generator
 * emits `bigint(col, { mode: 'number' })` for this type, and Drizzle forwards
 * the value to the driver unchanged — measured on 2026-09-17: an ISO string
 * stays a string, so Postgres answers `invalid input syntax for type bigint`;
 * a non-integer number is rounded with no warning (`1.5` → `2`). Only an
 * integer survives the column intact, so anything else is a validation error
 * here and never a raw database error downstream.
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

    if (typeof value !== 'number' || !Number.isInteger(value)) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: expected integer epoch, got ${typeof value}`,
      );
    }
  },
};
