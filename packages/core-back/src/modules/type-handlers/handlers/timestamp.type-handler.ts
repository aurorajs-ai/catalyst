import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types';

/**
 * Handler for the `timestamp` Aurora type: a numeric Unix epoch, which carries
 * no timezone by construction.
 *
 * **The server applies no timezone to a date field.** This handler declares NO
 * `format()`. The retired one was a copy of the `dateTime` handler's —
 * `toLocaleString('en-US', { timeZone })` — and was already inert here, because
 * its `string | Date` branch never sees a number. It is gone so it cannot wake
 * up if a caller ever passes a string.
 */
export const TimestampTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value === 'string' && isNaN(Date.parse(value))) {
      throw new Error(`${options?.fieldName ?? 'Field'}: "${value}" is not a valid timestamp`);
    }
  },

  /**
   * Sanitize: normalize to UTC ISO string before persisting.
   */
  sanitize(value: unknown): unknown {
    if (value === null || value === undefined) return value;

    if (typeof value === 'string' || value instanceof Date) {
      const date = new Date(value as string | number);
      if (isNaN(date.getTime())) return value;
      return date.toISOString();
    }

    return value;
  },
};
