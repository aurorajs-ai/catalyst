import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types';

/**
 * Handler for the `dateTime` Aurora type: a full ISO 8601 datetime exchanged and
 * persisted as a string (e.g. "2026-06-16T10:30:00.000Z").
 *
 * `dateTime` carries the ISO-string semantics that `timestamp` used before its
 * numeric-epoch re-model: `dateTime` is now the string datetime type, while
 * `timestamp` denotes a numeric Unix epoch. The two are intentionally distinct
 * handlers so the numeric `timestamp` handler can evolve without affecting
 * `dateTime`.
 */
export const DateTimeTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value === 'string' && isNaN(Date.parse(value))) {
      throw new Error(`${options?.fieldName ?? 'Field'}: "${value}" is not a valid dateTime`);
    }
  },

  /**
   * Sanitize: normalize to a UTC ISO datetime string before persisting.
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

  /**
   * Format: apply timezone when returning data to the consumer.
   */
  format(value: unknown, options?: TypeHandlerOptions): unknown {
    if (value === null || value === undefined) return value;
    if (!options?.timezone) return value;

    if (typeof value === 'string' || value instanceof Date) {
      const date = new Date(value as string | number);
      if (isNaN(date.getTime())) return value;
      return date.toLocaleString('en-US', { timeZone: options.timezone });
    }

    return value;
  },
};
